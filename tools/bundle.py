"""Inlines web/*.js into one page and writes exe/advisor.html (embedded into the .exe)."""
import os, re
root = os.path.dirname(os.path.abspath(__file__))
web = os.path.join(root, '..', 'web')
s = open(os.path.join(web, 'index.html'), encoding='utf-8').read()
out = re.sub(r'<script src="([^"]+)"></script>',
             lambda m: '<script>\n' + open(os.path.join(web, m.group(1)), encoding='utf-8').read().replace('</script', '<\\/script') + '\n</script>', s)
assert '<script src=' not in out
open(os.path.join(root, '..', 'exe', 'advisor.html'), 'w', encoding='utf-8').write(out)
print('wrote exe/advisor.html')
