import os

files = [
    r'c:\Users\k1374\Desktop\SA prep\Suhara Form\suhara-form\src\components\dashboard\modals\BulkStatusModal.tsx',
    r'c:\Users\k1374\Desktop\SA prep\Suhara Form\suhara-form\src\components\dashboard\modals\BulkWhatsAppModal.tsx',
    r'c:\Users\k1374\Desktop\SA prep\Suhara Form\suhara-form\src\components\dashboard\modals\TemplateManagerModal.tsx',
    r'c:\Users\k1374\Desktop\SA prep\Suhara Form\suhara-form\src\components\dashboard\modals\DetailItem.tsx'
]

for file_path in files:
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    content = content.replace('variant="zinc"', 'variant="slate"')
    content = content.replace("'zinc'", "'slate'")
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
