#!/usr/bin/env python3
"""Apply tree-surgery op files (src/ops/*.txt, in name order) to src/data.txt and write src/tree.txt.

Tree lines: 2 spaces per level, 'name|genes on|genes off|signals|note'.
Name prefixes: '@x ' lineage tag, '~' fetal or transient, '*' branch point that is also a lasting cell type.

Ops (a line starting with @op; the lines after it, up to the next op, are its body):
  @under P [< S]        body subtrees become children of P (appended, or inserted before child S)
  @wrap P : A ; B       body's first line is a new node under P that takes over P's children A, B...
  @move X > P [< S]     move node X under P
  @chain X              body lines (one level) become a chain of new nodes between X's parent and X
  @nest P : A > B > C   siblings under P become a chain A > B > C
  @rename X > New name
  @dissolve X           remove X, its children take its place
  @flag X : ~|*|-~|-*|@m|-@
  @set X                body line replaces X's line (children kept)
"""
import re, sys, glob, os
D = os.path.dirname(os.path.abspath(__file__))
OPS = 'under|wrap|move|chain|nest|rename|dissolve|flag|set'

class Node:
    def __init__(self, line):
        f = line.strip().split('|')
        nm = f[0]; self.tag = ''; self.tr = False; self.ct = False
        m = re.match(r'@(\w) ', nm)
        if m: self.tag, nm = m.group(1), nm[3:]
        if nm.startswith('~'): self.tr, nm = True, nm[1:]
        if nm.startswith('*'): self.ct, nm = True, nm[1:]
        self.name = nm.strip(); self.fields = (f[1:] + ['', '', '', ''])[:4]
        self.kids = []; self.par = None; self.leaf0 = False
    def line(self):
        p = (f'@{self.tag} ' if self.tag else '') + ('~' if self.tr else '') + ('*' if self.ct else '')
        return '|'.join([p + self.name] + self.fields)

def parse(lines):
    roots, stk = [], []
    ind = [len(l) - len(l.lstrip(' ')) for l in lines if l.strip() and not l.lstrip().startswith('#')]
    lines = [l[min(ind):] if l.strip() else l for l in lines] if ind else lines
    for ln in lines:
        if not ln.strip() or ln.lstrip().startswith('#'): continue
        d = (len(ln) - len(ln.lstrip(' '))) // 2; n = Node(ln)
        if d == 0: roots.append(n)
        else: n.par = stk[d - 1]; n.par.kids.append(n)
        del stk[d:]; stk.append(n)
    return roots

def walk(n):
    yield n
    for k in n.kids: yield from walk(k)

class Tree:
    def __init__(self, path):
        self.root = parse(open(path, encoding='utf8').read().split('\n'))[0]
        for n in walk(self.root): n.leaf0 = not n.kids
    def find(self, name):
        name = name.strip(); hits = [n for n in walk(self.root) if n.name == name]
        if len(hits) != 1: raise KeyError(f'{len(hits)} nodes named "{name}"')
        return hits[0]
    def detach(self, n):
        i = n.par.kids.index(n); n.par.kids.pop(i); return i
    def insert(self, p, n, before=None):
        n.par = p
        if before: p.kids.insert(p.kids.index(self.find(before)), n)
        else: p.kids.append(n)

def run(tree, op, arg, body):
    t = tree
    if op == 'under':
        p, _, s = arg.partition(' < ')
        p = t.find(p)
        for n in parse(body): t.insert(p, n, s or None)
    elif op == 'wrap':
        p, ks = arg.split(' : '); p = t.find(p)
        ks = [t.find(k) for k in ks.split(' ; ')]
        new = parse(body)[0]
        for k in ks:
            if k.par is not p: raise KeyError(f'"{k.name}" is not under "{p.name}"')
        i = min(p.kids.index(k) for k in ks)
        for k in ks: t.detach(k)
        extra = new.kids; new.kids = []
        for k in ks: k.par = new; new.kids.append(k)
        for k in extra: k.par = new; new.kids.append(k)
        new.par = p; p.kids.insert(i, new)
    elif op == 'move':
        x, _, rest = arg.partition(' > '); p, _, s = rest.partition(' < ')
        x = t.find(x); p = t.find(p)
        n = p
        while n:
            if n is x: raise KeyError(f'cannot move "{x.name}" under its own descendant')
            n = n.par
        t.detach(x); t.insert(p, x, s or None)
    elif op == 'chain':
        x = t.find(arg); news = parse(body)
        p = x.par; i = t.detach(x); top = news[0]; top.par = p; p.kids.insert(i, top); cur = top
        for n in news[1:]: n.par = cur; cur.kids.insert(0, n); cur = n
        x.par = cur; cur.kids.insert(0, x)
    elif op == 'nest':
        p, ch = arg.split(' : '); p = t.find(p); ch = [t.find(c) for c in ch.split(' > ')]
        for a, b in zip(ch, ch[1:]):
            if b.par is not p: raise KeyError(f'"{b.name}" is not under "{p.name}"')
            t.detach(b); b.par = a; a.kids.append(b)
    elif op == 'rename':
        x, new = arg.split(' > '); t.find(x).name = new.strip()
    elif op == 'dissolve':
        x = t.find(arg); p = x.par; i = t.detach(x)
        for k in reversed(x.kids): k.par = p; p.kids.insert(i, k)
    elif op == 'flag':
        x, f = arg.split(' : '); x = t.find(x); f = f.strip()
        if f == '~': x.tr = True; x.ct = False
        elif f == '*': x.ct = True; x.tr = False
        elif f == '-~': x.tr = False
        elif f == '-*': x.ct = False; x.keep = True
        elif f == '-@': x.tag = ''
        elif f.startswith('@'): x.tag = f[1]
    elif op == 'set':
        x = t.find(arg); n = parse(body)[0]
        x.name, x.fields = n.name, n.fields
        if n.tag: x.tag = n.tag
        x.tr, x.ct = n.tr, n.ct

def main():
    tree = Tree(os.path.join(D, 'data.txt')); errs = 0
    for f in sorted(glob.glob(os.path.join(D, 'ops', '*.txt'))):
        cur = None; ops = []
        for ln in open(f, encoding='utf8').read().split('\n'):
            if ln.startswith('#'): continue
            m = re.match(rf'@({OPS})\b ?(.*)', ln)
            if m: cur = [m.group(1), m.group(2).strip(), []]; ops.append(cur)
            elif ln.strip() and cur: cur[2].append(ln)
        for op, arg, body in ops:
            try: run(tree, op, arg, body)
            except Exception as e: errs += 1; print(f'{os.path.basename(f)}: @{op} {arg}: {e}')
    for n in walk(tree.root):
        if n.leaf0 and n.kids and not n.tr and not n.ct and not getattr(n, 'keep', False): n.ct = True
    out, names = [], {}
    def ser(n, d):
        out.append('  ' * d + n.line()); names[n.name] = names.get(n.name, 0) + 1
        for k in n.kids: ser(k, d + 1)
    ser(tree.root, 0)
    for k, v in names.items():
        if v > 1: errs += 1; print('duplicate name:', k)
    open(os.path.join(D, 'tree.txt'), 'w', encoding='utf8').write('\n'.join(out) + '\n')
    nodes = list(walk(tree.root))
    print(f'{len(nodes)} nodes, {sum(1 for n in nodes if not n.kids)} leaves, '
          f'{sum(1 for n in nodes if n.kids)} branch points, depth {max(len(out[i]) - len(out[i].lstrip()) for i in range(len(out))) // 2}, {errs} errors')
    sys.exit(1 if errs else 0)

if __name__ == '__main__': main()
