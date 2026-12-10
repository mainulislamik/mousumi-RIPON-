import re

with open('/root/stockwhisk/stockwhisk_updated/Caddyfile', 'r') as f:
    content = f.read()

# Remove tls internal from kiam.amarpdf.net block
old_block = '''kiam.amarpdf.net {
	tls internal
	encode gzip zstd'''

new_block = '''kiam.amarpdf.net {
	encode gzip zstd'''

if old_block in content:
    content = content.replace(old_block, new_block)
    with open('/root/stockwhisk/stockwhisk_updated/Caddyfile', 'w') as f:
        f.write(content)
    print('Removed tls internal successfully')
else:
    print('Block not found')
