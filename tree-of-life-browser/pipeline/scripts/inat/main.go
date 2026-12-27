package main
// obs mode:   stdin observations.csv, arg taxa file -> prints matching research-grade rows
// photo mode: stdin photos.csv, arg uuid file       -> prints matching rows
import ("bufio";"bytes";"fmt";"os";"encoding/hex")
func key(b []byte)(k [16]byte){ var t [32]byte; j:=0; for _,c:=range b { if c!='-' && j<32 {t[j]=c;j++} }; hex.Decode(k[:],t[:j]); return }
func main(){
 mode:=os.Args[1]; all:=len(os.Args)>3; f,_:=os.Open(os.Args[2]); s:=bufio.NewScanner(f)
 r:=bufio.NewReaderSize(os.Stdin,1<<22); w:=bufio.NewWriterSize(os.Stdout,1<<20); defer w.Flush(); n:=0; m:=0
 if mode=="obs" {
  want:=map[string]bool{}; for s.Scan(){want[s.Text()]=true}
  for { l,e:=r.ReadSlice('\n'); if len(l)>0 { n++; p:=bytes.Split(l,[]byte{'\t'}); if len(p)>7 && want[string(p[5])] && (all || !bytes.Equal(p[6],[]byte("casual"))) { m++; w.Write(p[5]);w.WriteByte('\t');w.Write(p[0]);w.WriteByte('\t');w.Write(p[6]);w.WriteByte('\n') } }; if e!=nil {break} }
 } else {
  want:=map[[16]byte]bool{}; for s.Scan(){want[key(s.Bytes())]=true}
  for { l,e:=r.ReadSlice('\n'); if len(l)>0 { n++; a:=bytes.IndexByte(l,'\t'); b:=a+1+bytes.IndexByte(l[a+1:],'\t'); c:=b+1+36; if a>0 && b>a && c<=len(l) && want[key(l[b+1:c])] { m++; w.Write(l) } }; if e!=nil {break} }
 }
 fmt.Fprintln(os.Stderr,"rows",n,"kept",m)
}
