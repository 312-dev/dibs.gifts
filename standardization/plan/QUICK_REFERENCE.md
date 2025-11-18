# daisyUI Migration Quick Reference

Common patterns and replacements for the Mantine to daisyUI migration.

---

## Component Import Changes

### Before (Mantine)
```tsx
import { Button, Card, Input, Modal } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { modals } from '@mantine/modals';
```

### After (daisyUI)
```tsx
import { Button, Card, Input, Modal } from '@/shared/ui';
import { showNotification } from '@/shared/lib/toast';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
```

---

## Common Component Patterns

### Button

#### Before (Mantine)
```tsx
<Button variant="filled" color="blue" fullWidth>
  Click Me
</Button>
```

#### After (daisyUI)
```tsx
<Button variant="default" className="w-full">
  Click Me
</Button>
```

---

### Card

#### Before (Mantine)
```tsx
<Card shadow="sm" p="lg">
  <Card.Section>
    <Text weight={500}>Title</Text>
  </Card.Section>
  <Text size="sm" c="dimmed">
    Description
  </Text>
</Card>
```

#### After (daisyUI)
```tsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    <Text className="text-sm text-base-content/60">
      Description
    </Text>
  </CardContent>
</Card>
```

---

### Input

#### Before (Mantine)
```tsx
<Input.Wrapper label="Name" description="Your full name" error={errors.name}>
  <Input
    placeholder="Enter name"
    {...form.getInputProps('name')}
  />
</Input.Wrapper>
```

#### After (daisyUI)
```tsx
<FormField
  label="Name"
  description="Your full name"
  error={errors.name}
>
  <Input
    placeholder="Enter name"
    {...form.getInputProps('name')}
  />
</FormField>
```

---

### Modal

#### Before (Mantine)
```tsx
<Modal opened={opened} onClose={close} title="Edit Item">
  <Stack>
    <Input label="Name" />
    <Button onClick={handleSave}>Save</Button>
  </Stack>
</Modal>
```

#### After (daisyUI)
```tsx
<Modal opened={opened} onClose={close} title="Edit Item">
  <Stack gap="md">
    <FormField label="Name">
      <Input />
    </FormField>
    <Button onClick={handleSave}>Save</Button>
  </Stack>
</Modal>
```

---

### Notifications

#### Before (Mantine)
```tsx
notifications.show({
  title: 'Success',
  message: 'Item created successfully!',
  color: 'green',
});
```

#### After (daisyUI)
```tsx
showNotification({
  title: 'Success',
  message: 'Item created successfully!',
  color: 'success',
});
```

---

### Confirm Modal

#### Before (Mantine)
```tsx
modals.openConfirmModal({
  title: 'Delete Item',
  children: 'Are you sure you want to delete this item?',
  labels: { confirm: 'Delete', cancel: 'Cancel' },
  confirmProps: { color: 'red' },
  onConfirm: async () => {
    await deleteItem();
  },
});
```

#### After (daisyUI)
```tsx
const { confirmModalState, openConfirmModal, closeConfirmModal } = useConfirmModal();

// In handler:
openConfirmModal({
  title: 'Delete Item',
  message: 'Are you sure you want to delete this item?',
  confirmLabel: 'Delete',
  confirmVariant: 'destructive',
  onConfirm: async () => {
    await deleteItem();
  },
});

// In JSX:
{confirmModalState && (
  <ConfirmModal
    opened={confirmModalState.opened}
    onClose={closeConfirmModal}
    onConfirm={confirmModalState.onConfirm}
    title={confirmModalState.title}
    confirmLabel={confirmModalState.confirmLabel}
    confirmVariant={confirmModalState.confirmVariant}
  >
    {confirmModalState.message}
  </ConfirmModal>
)}
```

---

### Select

#### Before (Mantine)
```tsx
<Select
  label="Type"
  data={[
    { value: 'BIRTHDAY', label: 'Birthday' },
    { value: 'CUSTOM', label: 'Custom' },
  ]}
  {...form.getInputProps('type')}
/>
```

#### After (daisyUI)
```tsx
<FormField label="Type">
  <Select
    options={[
      { value: 'BIRTHDAY', label: 'Birthday' },
      { value: 'CUSTOM', label: 'Custom' },
    ]}
    {...form.getInputProps('type')}
  />
</FormField>
```

---

### Checkbox

#### Before (Mantine)
```tsx
<Checkbox
  label="I agree"
  {...form.getInputProps('agreed', { type: 'checkbox' })}
/>
```

#### After (daisyUI)
```tsx
<label className="label cursor-pointer">
  <span className="label-text">I agree</span>
  <Checkbox {...form.getInputProps('agreed', { type: 'checkbox' })} />
</label>
```

---

### Radio Group

#### Before (Mantine)
```tsx
<Radio.Group
  label="Select option"
  {...form.getInputProps('option')}
>
  <Radio value="1" label="Option 1" />
  <Radio value="2" label="Option 2" />
</Radio.Group>
```

#### After (daisyUI)
```tsx
<FormField label="Select option">
  <RadioGroup>
    <label className="label cursor-pointer">
      <span className="label-text">Option 1</span>
      <Radio
        value="1"
        {...form.getInputProps('option')}
      />
    </label>
    <label className="label cursor-pointer">
      <span className="label-text">Option 2</span>
      <Radio
        value="2"
        {...form.getInputProps('option')}
      />
    </label>
  </RadioGroup>
</FormField>
```

---

### Switch

#### Before (Mantine)
```tsx
<Switch
  label="Enable notifications"
  {...form.getInputProps('notifications', { type: 'checkbox' })}
/>
```

#### After (daisyUI)
```tsx
<label className="label cursor-pointer">
  <span className="label-text">Enable notifications</span>
  <Switch {...form.getInputProps('notifications', { type: 'checkbox' })} />
</label>
```

---

### Tabs

#### Before (Mantine)
```tsx
<Tabs value={activeTab} onChange={setActiveTab}>
  <Tabs.List>
    <Tabs.Tab value="overview">Overview</Tabs.Tab>
    <Tabs.Tab value="settings">Settings</Tabs.Tab>
  </Tabs.List>

  <Tabs.Panel value="overview">
    Overview content
  </Tabs.Panel>

  <Tabs.Panel value="settings">
    Settings content
  </Tabs.Panel>
</Tabs>
```

#### After (daisyUI)
```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <TabsList>
    <TabsTab value="overview">Overview</TabsTab>
    <TabsTab value="settings">Settings</TabsTab>
  </TabsList>

  <TabsPanel value="overview">
    Overview content
  </TabsPanel>

  <TabsPanel value="settings">
    Settings content
  </TabsPanel>
</Tabs>
```

---

### Progress

#### Before (Mantine)
```tsx
<Progress value={50} color="blue" />
```

#### After (daisyUI)
```tsx
<Progress value={50} variant="primary" />
```

---

### Loader

#### Before (Mantine)
```tsx
<Loader size="md" />
```

#### After (daisyUI)
```tsx
<Loader size="md" variant="spinner" />
```

---

### Skeleton

#### Before (Mantine)
```tsx
<Skeleton height={50} radius="md" />
```

#### After (daisyUI)
```tsx
<Skeleton height={50} className="rounded-box" />
```

---

### Avatar

#### Before (Mantine)
```tsx
<Avatar src={user.avatar} alt={user.name} size="lg">
  {user.name.charAt(0)}
</Avatar>
```

#### After (daisyUI)
```tsx
<Avatar
  src={user.avatar}
  alt={user.name}
  fallback={user.name.charAt(0)}
  size="lg"
/>
```

---

### Badge

#### Before (Mantine)
```tsx
<Badge color="green" variant="filled">
  Active
</Badge>
```

#### After (daisyUI)
```tsx
<Badge variant="success">
  Active
</Badge>
```

---

### Tooltip

#### Before (Mantine)
```tsx
<Tooltip label="Click to edit">
  <ActionIcon>
    <IconEdit />
  </ActionIcon>
</Tooltip>
```

#### After (daisyUI)
```tsx
<Tooltip label="Click to edit" position="top">
  <ActionIcon>
    <Edit className="w-4 h-4" />
  </ActionIcon>
</Tooltip>
```

---

### Menu / Dropdown

#### Before (Mantine)
```tsx
<Menu>
  <Menu.Target>
    <Button>Menu</Button>
  </Menu.Target>
  <Menu.Dropdown>
    <Menu.Label>Actions</Menu.Label>
    <Menu.Item>Edit</Menu.Item>
    <Menu.Item>Delete</Menu.Item>
  </Menu.Dropdown>
</Menu>
```

#### After (daisyUI)
```tsx
<div className="dropdown">
  <div tabIndex={0} role="button">
    <Button>Menu</Button>
  </div>
  <Menu tabIndex={0} className="dropdown-content z-1 shadow">
    <MenuLabel>Actions</MenuLabel>
    <MenuItem><a>Edit</a></MenuItem>
    <MenuItem><a>Delete</a></MenuItem>
  </Menu>
</div>
```

---

### Stack Layout

#### Before (Mantine)
```tsx
<Stack spacing="md" align="center">
  <Text>Item 1</Text>
  <Text>Item 2</Text>
</Stack>
```

#### After (daisyUI)
```tsx
<Stack gap="md" align="center">
  <Text>Item 1</Text>
  <Text>Item 2</Text>
</Stack>
```

---

### Group Layout

#### Before (Mantine)
```tsx
<Group spacing="sm" position="apart">
  <Button>Cancel</Button>
  <Button>Save</Button>
</Group>
```

#### After (daisyUI)
```tsx
<Group gap="sm" justify="between">
  <Button>Cancel</Button>
  <Button>Save</Button>
</Group>
```

---

### Divider

#### Before (Mantine)
```tsx
<Divider label="OR" labelPosition="center" />
```

#### After (daisyUI)
```tsx
<Divider label="OR" />
```

---

## Color/Variant Mappings

### Button Variants
| Mantine | daisyUI |
|---------|---------|
| `variant="filled"` | `variant="default"` |
| `variant="outline"` | `variant="outline"` |
| `variant="subtle"` | `variant="ghost"` |
| `variant="light"` | `variant="secondary"` |
| `color="red"` (filled) | `variant="destructive"` |

### Badge Variants
| Mantine | daisyUI |
|---------|---------|
| `color="blue"` | `variant="primary"` |
| `color="gray"` | `variant="default"` (neutral) |
| `color="red"` | `variant="destructive"` (error) |
| `color="green"` | `variant="success"` |
| `color="yellow"` | `variant="warning"` |

### Notification Colors
| Mantine | daisyUI |
|---------|---------|
| `color="green"` | `color="success"` |
| `color="red"` | `color="error"` |
| `color="blue"` | `color="info"` |
| `color="yellow"` | `color="warning"` |

---

## Prop Mappings

### Common Props

| Mantine Prop | daisyUI Equivalent |
|--------------|-------------------|
| `fullWidth` | `className="w-full"` |
| `size="sm"` | `inputSize="sm"` (for Input/Textarea) or `size="sm"` |
| `p="md"` | `className="p-4"` |
| `m="lg"` | `className="m-6"` |
| `mt="sm"` | `className="mt-2"` |
| `c="dimmed"` | `className="text-base-content/60"` |
| `fw={500}` | `className="font-medium"` |
| `shadow="sm"` | `className="shadow-sm"` |

### Size Mappings

| Mantine Size | Tailwind Class |
|--------------|----------------|
| `xs` | `gap-1`, `text-xs`, etc. |
| `sm` | `gap-2`, `text-sm`, etc. |
| `md` | `gap-4`, `text-base`, etc. |
| `lg` | `gap-6`, `text-lg`, etc. |
| `xl` | `gap-8`, `text-xl`, etc. |

---

## Styling Changes

### Before (Mantine Props)
```tsx
<Card p="lg" shadow="sm" withBorder>
  <Text size="lg" weight={500} c="dimmed">
    Hello
  </Text>
</Card>
```

### After (Tailwind Classes)
```tsx
<Card className="p-6 shadow-sm border border-base-300">
  <Text className="text-lg font-medium text-base-content/60">
    Hello
  </Text>
</Card>
```

---

## Form Integration

### React Hook Form Pattern

#### Before (Mantine)
```tsx
const form = useForm({
  initialValues: {
    name: '',
    email: '',
    agreed: false,
  },
});

<form onSubmit={form.onSubmit(handleSubmit)}>
  <Input label="Name" {...form.getInputProps('name')} />
  <Input label="Email" {...form.getInputProps('email')} />
  <Checkbox label="Agree" {...form.getInputProps('agreed', { type: 'checkbox' })} />
  <Button type="submit">Submit</Button>
</form>
```

#### After (daisyUI)
```tsx
const form = useForm({
  initialValues: {
    name: '',
    email: '',
    agreed: false,
  },
});

<form onSubmit={form.onSubmit(handleSubmit)}>
  <FormField label="Name" error={form.errors.name}>
    <Input {...form.getInputProps('name')} />
  </FormField>
  <FormField label="Email" error={form.errors.email}>
    <Input type="email" {...form.getInputProps('email')} />
  </FormField>
  <label className="label cursor-pointer">
    <span className="label-text">Agree</span>
    <Checkbox {...form.getInputProps('agreed', { type: 'checkbox' })} />
  </label>
  <Button type="submit">Submit</Button>
</form>
```

---

## Theme/Color Access

### Before (Mantine)
```tsx
import { useMantineColorScheme } from '@mantine/core';

const { colorScheme, toggleColorScheme } = useMantineColorScheme();
```

### After (next-themes)
```tsx
import { useTheme } from 'next-themes';

const { theme, setTheme } = useTheme();

// Toggle
setTheme(theme === 'dark' ? 'light' : 'dark');
```

---

## Icon Changes

### Before (Mantine)
```tsx
import { IconEdit, IconTrash } from '@tabler/icons-react';

<ActionIcon>
  <IconEdit size={16} />
</ActionIcon>
```

### After (lucide-react)
```tsx
import { Edit, Trash } from 'lucide-react';

<ActionIcon>
  <Edit className="w-4 h-4" />
</ActionIcon>
```

---

## Common Gotchas

### 1. Input Size Prop
- Mantine: `size="md"`
- daisyUI: `inputSize="md"` (to avoid HTML size attribute conflict)

### 2. Checkbox/Switch onChange
- Add `onCheckedChange` prop for React Hook Form compatibility
- Both `onChange` and `onCheckedChange` are supported

### 3. Modal Backdrop
- Mantine: Automatic backdrop
- daisyUI: Requires explicit backdrop div with `modal-backdrop` class

### 4. Form Errors
- Mantine: `Input.Wrapper` handles error display
- daisyUI: Use `FormField` component or add error text manually

### 5. Button Loading State
- Mantine: `loading` prop
- daisyUI: Add `loading` class to button

---

## Performance Tips

1. **Use className over inline styles**
   - Tailwind classes compile to CSS, no runtime cost
   - Mantine props have runtime overhead

2. **Avoid dynamic classes**
   ```tsx
   // ❌ Bad
   <div className={`text-${color}-500`} />

   // ✅ Good
   <div className={color === 'red' ? 'text-red-500' : 'text-blue-500'} />
   ```

3. **Use daisyUI semantic classes**
   ```tsx
   // ✅ Good - adapts to theme
   <div className="bg-base-100 text-base-content" />
   ```

---

## Accessibility

- daisyUI components are built with accessibility in mind
- Maintain proper ARIA labels and roles
- Use semantic HTML when possible
- Test keyboard navigation

---

## Quick Checklist

When migrating a component:

1. [ ] Remove Mantine imports
2. [ ] Add daisyUI component imports
3. [ ] Update prop names (fullWidth → className="w-full")
4. [ ] Replace color props with variant props
5. [ ] Replace spacing props with Tailwind classes
6. [ ] Test component rendering
7. [ ] Test dark mode
8. [ ] Verify accessibility

---

## Need Help?

- **daisyUI Docs:** https://daisyui.com/components/
- **Tailwind Docs:** https://tailwindcss.com/docs
- **Full Migration Plan:** [MANTINE_TO_DAISYUI_MIGRATION.md](./MANTINE_TO_DAISYUI_MIGRATION.md)
