import re

with open('/root/stockwhisk/stockwhisk_updated/Caddyfile', 'r') as f:
    content = f.read()

old_block = 'kiam.amarpdf.net {\n\tencode gzip zstd'
new_block = 'kiam.amarpdf.net {\n\ttls internal\n\tencode gzip zstd'

if old_block in content:
    content = content.replace(old_block, new_block)
    with open('/root/stockwhisk/stockwhisk_updated/Caddyfile', 'w') as f:
        f.write(content)
    print('Updated successfully')
else:
    print('Block not found')
