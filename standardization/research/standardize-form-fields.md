# Lack of a Standardized Form Field Component

**Finding:** Forms are built by manually combining `Input.Wrapper` with custom input components, leading to significant code duplication and potential inconsistencies.

**Files Involved:**
- `app/app/onboarding/components/OnboardingForm.tsx`
- Other forms throughout the application.

**Description:**
In forms like the `OnboardingForm`, each field is constructed by manually composing a Mantine `<Input.Wrapper>` with a custom-wrapped input component (e.g., `<Input />`, `<Textarea />`).

This pattern looks like this for every field:
```tsx
<Input.Wrapper
  label="Full Name"
  description="This is how your name will be displayed to others."
  error={form.errors.name}
>
  <Input
    placeholder="Enter your full name"
    {...form.getInputProps('name')}
  />
</Input.Wrapper>
```

**Impact:**
- **Code Duplication**: This structure is repeated for every single field, making forms verbose and full of boilerplate.
- **Inconsistent Implementation**: It is easy for developers to structure fields slightly differently across various forms (e.g., forgetting a `description` or using `Input.Label` separately), leading to visual and structural inconsistencies.
- **Maintenance Difficulty**: If you want to change how form fields are structured or how errors are displayed, you would need to find and update every instance of this pattern across the entire application.

**Recommendation:**
Abstract the entire field unit (label, description, input, error) into a single, reusable `FormField` component.

1.  **Create a `FormField` Component**: This component would encapsulate the logic for displaying all parts of a form field, providing a single, consistent interface.
2.  **Define a Clean API**: The `FormField` component could accept props like `label`, `description`, and the form control itself as a `children`. It could also integrate with Mantine's form context to handle error display automatically.
3.  **Example of Improved Usage**:
    ```tsx
    // The new, cleaner way to define a form field
    <FormField
      label="Full Name"
      description="This is how your name will be displayed to others."
      error={form.errors.name}
    >
      <Input
        placeholder="Enter your full name"
        {...form.getInputProps('name')}
      />
    </FormField>
    ```
4.  **Benefits**:
    - **Reduces Boilerplate**: Drastically simplifies form creation and makes the code easier to read.
    - **Enforces Consistency**: Ensures that all form fields across the application have the same structure, styling, and behavior.
    - **Improves Maintainability**: Allows for changes to form field layout and styling in a single, centralized location.
