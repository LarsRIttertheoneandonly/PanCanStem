// Pull selected sequences out of remote NCBI BLAST protein volumes with coalesced HTTP range reads.
package main
import ("bufio";"encoding/binary";"flag";"fmt";"io";"net/http";"os";"sort";"strings";"sync";"sync/atomic";"time")
var base=flag.String("base","","");var db=flag.String("db","","");var want=flag.String("want","","dir with <vol>.bin (oid,taxid int32 LE)")
var out=flag.String("out","","");var gap=flag.Int64("gap",131072,"");var conc=flag.Int("conc",48,"");var vconc=flag.Int("vconc",6,"");var width=flag.Int("w",2,"")
var cl *http.Client; var sem chan struct{}; var got int64
const AA="-ABCDEFGHIKLMNPQRSTVWXYZU*OJ"
func fetch(key string,a,b int64)([]byte,error){ // [a,b)
	sem<-struct{}{}; defer func(){<-sem}()
	var last error
	for t:=0;t<8;t++{
		if t>0{time.Sleep(time.Duration(400*(1<<uint(t)))*time.Millisecond)}
		rq,_:=http.NewRequest("GET",*base+"/"+key,nil); if b>0{rq.Header.Set("Range",fmt.Sprintf("bytes=%d-%d",a,b-1))}
		rs,e:=cl.Do(rq); if e!=nil{last=e;continue}
		if rs.StatusCode!=200&&rs.StatusCode!=206{io.Copy(io.Discard,rs.Body);rs.Body.Close();last=fmt.Errorf("%s %d",key,rs.StatusCode);continue}
		var buf []byte; if b>0{buf=make([]byte,b-a);_,e=io.ReadFull(rs.Body,buf)}else{buf,e=io.ReadAll(rs.Body)}
		rs.Body.Close(); if e!=nil{last=e;continue}
		atomic.AddInt64(&got,int64(len(buf))); return buf,nil}
	return nil,last}
type W struct{oid,tax int32}
type iv struct{a,b int64; i int}
func fetchAll(key string,v []iv)([][]byte,error){
	res:=make([][]byte,len(v)); type seg struct{a,b int64; m []iv}; var S []seg
	for _,x:=range v{ n:=len(S); if n>0&&x.a-S[n-1].b<*gap&&x.b-S[n-1].a<(48<<20){ if x.b>S[n-1].b{S[n-1].b=x.b}; S[n-1].m=append(S[n-1].m,x)}else{S=append(S,seg{x.a,x.b,[]iv{x}})}}
	var wg sync.WaitGroup; var ferr atomic.Value; lim:=make(chan struct{},*conc)
	for _,s:=range S{ wg.Add(1); lim<-struct{}{}; go func(s seg){defer wg.Done(); defer func(){<-lim}(); b,e:=fetch(key,s.a,s.b); if e!=nil{ferr.Store(e);return}
		for _,x:=range s.m{ c:=make([]byte,x.b-x.a); copy(c,b[x.a-s.a:x.b-s.a]); res[x.i]=c}}(s)}
	wg.Wait(); if e:=ferr.Load();e!=nil{return nil,e.(error)}; return res,nil}
// --- minimal BER
type node struct{tag byte; val []byte; kids []*node}
func ber(b []byte,p int,end int,indef bool)([]*node,int){
	var r []*node
	for p<end{ if indef&&b[p]==0&&p+1<end&&b[p+1]==0{return r,p+2}
		tag:=b[p];p++; if p>=end{break}; l:=int(b[p]);p++; n:=&node{tag:tag}
		if l==0x80{ n.kids,p=ber(b,p,end,true)}else{ if l>0x80{k:=l&0x7f;l=0;for i:=0;i<k&&p<end;i++{l=l<<8|int(b[p]);p++}}; if p+l>end{l=end-p}
			if tag&0x20!=0{n.kids,_=ber(b,p,p+l,false)}else{n.val=b[p:p+l]}; p+=l}
		r=append(r,n)}
	return r,p}
func find(n *node,tag byte)*node{ if n.tag==tag{return n}; for _,k:=range n.kids{ if f:=find(k,tag);f!=nil{return f}}; return nil}
func num(b []byte)int{v:=0;for _,x:=range b{v=v<<8|int(x)};return v}
func header(b []byte,tax int32)(string,string){
	t,_:=ber(b,0,len(b),false); if len(t)==0{return "?",""}; var ba,bt string; best:=-1
	for _,d:=range t[0].kids{ title,acc:="","";tx:=0
		for _,f:=range d.kids{ switch f.tag{ case 0xa0: if s:=find(f,0x1a);s!=nil{title=string(s.val)}; case 0xa1: 
				if a:=find(f,0xa1);a!=nil{ for _,k:=range f.kids{ if q:=findAcc(k);q!=""{acc=q;break}}}
			case 0xa2: if s:=find(f,0x02);s!=nil{tx=num(s.val)}}}
		sc:=0; if int32(tx)==tax{sc=1}; if sc>best{best=sc;ba,bt=acc,title}}
	return ba,bt}
func findAcc(n *node)string{ // textseq-id accession = [1] VisibleString
	if n.tag==0xa1{ for _,k:=range n.kids{ if k.tag==0x1a{return string(k.val)}}}
	for _,k:=range n.kids{ if s:=findAcc(k);s!=""{return s}}; return ""}
func vol(v int)error{
	vs:=fmt.Sprintf("%0*d",*width,v); raw,e:=os.ReadFile(*want+"/"+vs+".bin"); if e!=nil{return nil}
	of:=*out+"/"+*db+"."+vs+".faa"; if _,e:=os.Stat(of);e==nil{return nil}
	ws:=make([]W,len(raw)/8); for i:=range ws{ws[i]=W{int32(binary.LittleEndian.Uint32(raw[i*8:])),int32(binary.LittleEndian.Uint32(raw[i*8+4:]))}}
	sort.Slice(ws,func(i,j int)bool{return ws[i].oid<ws[j].oid}); if len(ws)==0{return nil}
	k:=*db+"."+vs; pin,e:=fetch(k+".pin",0,0); if e!=nil{return e}
	p:=0; i4:=func()int{x:=int(binary.BigEndian.Uint32(pin[p:]));p+=4;return x}
	ver:=i4();i4(); if ver==5{i4()}; n:=i4();p+=n; if ver==5{n=i4();p+=n}; n=i4();p+=n; ns:=i4();p+=8;p+=4
	H:=pin[p:p+4*(ns+1)]; Q:=pin[p+4*(ns+1):p+8*(ns+1)]; at:=func(b []byte,i int32)int64{return int64(binary.BigEndian.Uint32(b[4*int(i):]))}
	var hq,sq []iv
	for i,w:=range ws{ hq=append(hq,iv{at(H,w.oid),at(H,w.oid+1),i}); sq=append(sq,iv{at(Q,w.oid),at(Q,w.oid+1)-1,i})}
	pin=nil
	// de-dup identical oids (same protein wanted for two taxa) handled naturally: same interval twice
	hs,e:=fetchAll(k+".phr",hq); if e!=nil{return e}; ss,e:=fetchAll(k+".psq",sq); if e!=nil{return e}
	f,_:=os.Create(of+".tmp"); bw:=bufio.NewWriterSize(f,1<<20)
	for i,w:=range ws{ a,t:=header(hs[i],w.tax); if j:=strings.LastIndex(t," [");j>0{t=t[:j]}; if len(t)>90{t=t[:90]}
		s:=ss[i]; for j,c:=range s{ if int(c)<len(AA){s[j]=AA[c]}else{s[j]='X'}}
		fmt.Fprintf(bw,">%d|%s|%s\n",w.tax,a,strings.ReplaceAll(t,"\n"," ")); bw.Write(s); bw.WriteByte('\n')}
	bw.Flush(); f.Close(); return os.Rename(of+".tmp",of)}
func main(){ flag.Parse(); sem=make(chan struct{},*conc); os.MkdirAll(*out,0755)
	tr:=http.DefaultTransport.(*http.Transport).Clone(); tr.MaxIdleConnsPerHost=*conc; tr.MaxConnsPerHost=*conc; tr.ForceAttemptHTTP2=false; tr.TLSNextProto=nil; cl=&http.Client{Transport:tr,Timeout:10*time.Minute}
	var vs []int; for _,a:=range flag.Args(){ var x,y int; if n,_:=fmt.Sscanf(a,"%d-%d",&x,&y);n==2{for i:=x;i<=y;i++{vs=append(vs,i)}}else{fmt.Sscanf(a,"%d",&x);vs=append(vs,x)}}
	t0:=time.Now(); ch:=make(chan int); var wg sync.WaitGroup; var done int64
	for i:=0;i<*vconc;i++{ wg.Add(1); go func(){defer wg.Done(); for v:=range ch{ if e:=vol(v);e!=nil{fmt.Println("FAIL",v,e)}else{ d:=atomic.AddInt64(&done,1); s:=time.Since(t0).Seconds(); fmt.Printf("vol %d ok  %d/%d  %.0fs  %.1f GB  %.0f MB/s\n",v,d,len(vs),s,float64(atomic.LoadInt64(&got))/1e9,float64(atomic.LoadInt64(&got))/1e6/s)}}}()}
	for _,v:=range vs{ch<-v}; close(ch); wg.Wait(); fmt.Println("DONE",time.Since(t0))}
