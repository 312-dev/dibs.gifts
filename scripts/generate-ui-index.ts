
import { readdir, writeFile } from 'fs/promises';
import path from 'path';

const uiDir = path.resolve(process.cwd(), 'app/shared/ui');

async function generateIndex() {
  try {
    const files = await readdir(uiDir);
    const exports = files
      .filter(
        (file) =>
          (file.endsWith('.tsx') && file !== 'index.ts') ||
          (file.endsWith('.ts') && file !== 'index.ts')
      )
      .map((file) => {
        const componentName = path.basename(file, path.extname(file));
        const exportName = componentName
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join('');

        if (componentName === 'card') {
          return `export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent } from './${componentName}';`;
        }
        if (componentName === 'menu') {
          return `export { Menu, MenuTarget, MenuDropdown, MenuItem, MenuLabel, MenuDivider } from './${componentName}';`;
        }
        if (componentName === 'tabs') {
          return `export { Tabs, TabsList, TabsTab, TabsPanel } from './${componentName}';`;
        }
        if (componentName === 'radio') {
          return `export { Radio, RadioGroup, type RadioProps } from './${componentName}';`;
        }
        if (componentName === 'popover') {
          return `export { Popover, type PopoverProps, type PopoverTargetProps, type PopoverDropdownProps } from './${componentName}';`;
        }
        if (componentName === 'modal') {
          return `export { Modal, ModalHeader, ModalFooter, ModalTitle, ModalDescription, type ModalProps } from './${componentName}';`;
        }
        if (componentName === 'divider') {
          return `export { Divider } from './divider';\nexport { Divider as Separator } from './divider';`;
        }

        // Attempt to find props type
        return `export { ${exportName} } from './${componentName}';`;
      });

    const indexContent = `${exports.join('\n')}\n`;
    await writeFile(path.join(uiDir, 'index.ts'), indexContent);
    console.log('app/shared/ui/index.ts generated successfully.');
  } catch (error) {
    console.error('Error generating app/shared/ui/index.ts:', error);
  }
}

generateIndex();
