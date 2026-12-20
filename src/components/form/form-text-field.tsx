import { Controller, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';

import { TextField, type TextFieldProps } from '@/components/ui';

import { useFieldError } from './use-field-error';

export type FormTextFieldProps<T extends FieldValues> = Omit<
  TextFieldProps,
  'value' | 'onChangeText' | 'onBlur' | 'error' | 'ref'
> & {
  control: Control<T, unknown, FieldValues>;
  name: FieldPathByValue<T, string>;
};

/** A text field connected to a form, showing its translated validation error. */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  ...rest
}: FormTextFieldProps<T>) {
  const fieldError = useFieldError();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          ref={field.ref}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldError(fieldState.error)}
          {...rest}
        />
      )}
    />
  );
}
