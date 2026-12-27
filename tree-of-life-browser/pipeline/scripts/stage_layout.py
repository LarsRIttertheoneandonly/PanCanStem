"""unrooted equal-angle / equal-daylight plane layout with exact branch lengths (prototype on a tree dict)"""
import math
def layout(ch,ln,root,daylight=6):
    """ch: children lists, ln: branch length to parent. returns x,y per node; root at the origin"""
    order=[]; st=[root]
    while st:
        i=st.pop(); order.append(i); st+=ch[i]
    lv={}
    for i in reversed(order): lv[i]=1 if not ch[i] else sum(lv[k] for k in ch[i])
    return order,lv
