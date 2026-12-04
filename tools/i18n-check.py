"""Checks a translation against i18n/source.json:

  python3 tools/i18n-check.py es        (or several: es fr de)

- anything that reads as an English sentence has a translation (names and
  the like may stay as they are, and are left out of the file)
- each translation keeps the piece's tags (<0>...</0>, <1/>) exactly once each,
  properly nested (their order may change to suit the language)
- nothing that reads as an English sentence was left in English
It prints what's wrong and exits non-zero if anything is.
"""
import json, re, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'i18n', 'source.json')
TAG = re.compile(r'<(\d+)/>|<(\d+)>|</(\d+)>')


def tags_ok(s, n):
    seen, stack, count = set(), [], 0
    for m in TAG.finditer(s):
        i = int(m.group(1) or m.group(2) or m.group(3))
        if i >= n:
            return False
        if m.group(3) is not None:
            if not stack or stack.pop() != i:
                return False
            continue
        if i in seen:
            return False
        seen.add(i)
        count += 1
        if m.group(2) is not None:
            stack.append(i)
    return not stack and count == n


def tag_count(s):
    return len(set(int(m.group(1) or m.group(2)) for m in TAG.finditer(s) if m.group(3) is None))


def englishy(s):
    words = re.findall(r"[A-Za-z’']+", TAG.sub(' ', s))
    common = {'the', 'and', 'to', 'of', 'a', 'in', 'for', 'with', 'my', 'i', 'it', 'is', 'on', 'that', 'was', 'from', 'by', 'at', 'as', 'your', 'you', 'this', 'what', 'how'}
    return len(words) >= 4 and sum(w.lower() in common for w in words) >= 2


def main():
    src = [x['k'] for x in json.load(open(SRC, encoding='utf-8'))]
    bad = 0
    for code in sys.argv[1:]:
        path = os.path.join(HERE, '..', 'i18n', code + '.json')
        try:
            tr = json.load(open(path, encoding='utf-8'))
        except Exception as e:
            print(f'{code}: cannot read {path}: {e}')
            bad += 1
            continue
        missing = [k for k in src if k not in tr]
        extra = [k for k in tr if k not in set(src)]
        broken = [k for k in src if k in tr and not tags_ok(tr[k], tag_count(k))]
        untranslated = [k for k in src if tr.get(k, k) == k and englishy(k)]
        print(f'{code}: {len(tr)} entries ({len(missing)} pieces stay as they are), not in source {len(extra)}, tags broken {len(broken)}, left in English {len(untranslated)}')
        for name, lst in (('tags broken', broken), ('left in English', untranslated)):
            for k in lst[:8]:
                print(f'   {name}: {k[:110]!r}' + (f' -> {tr.get(k, "")[:80]!r}' if name == 'tags broken' else ''))
        bad += bool(broken or untranslated)
    sys.exit(1 if bad else 0)


main()
