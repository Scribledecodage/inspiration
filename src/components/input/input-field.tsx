import TextArea from 'react-textarea-autosize';
import cn from 'clsx';
import type { User, EditableData } from '@lib/types/user';
import type { KeyboardEvent, ChangeEvent } from 'react';
import type { HTMLInputTypeAttribute } from 'react';

export type InputFieldProps = {
  label: string;
  inputId: EditableData | Extract<keyof User, 'username'>;
  inputValue: string | null;
  inputLimit?: number;
  useTextArea?: boolean;
  inputType?: HTMLInputTypeAttribute;
  inputPlaceholder?: string;
  errorMessage?: string;
  /** Case pleine, avec le libellé au-dessus (formulaire de profil). */
  filled?: boolean;
  handleChange: (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => void;
  handleKeyboardShortcut?: ({
    key,
    ctrlKey
  }: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
};

export function InputField({
  label,
  inputId,
  inputValue,
  inputLimit,
  useTextArea,
  inputType = 'text',
  inputPlaceholder,
  errorMessage,
  filled,
  handleChange,
  handleKeyboardShortcut
}: InputFieldProps): JSX.Element {
  const slicedInputValue = inputValue?.slice(0, inputLimit) ?? '';

  const inputLength = slicedInputValue.length;
  const isHittingInputLimit = inputLimit && inputLength > inputLimit;

  if (filled)
    return (
      <div className='flex flex-col gap-1.5'>
        <label
          className='text-[15px] font-semibold text-light-primary dark:text-dark-primary'
          htmlFor={inputId}
        >
          {label}
        </label>
        <div
          className={cn(
            'relative min-w-0 rounded-xl border bg-main-search-background',
            errorMessage
              ? 'border-accent-red'
              : 'border-light-border focus-within:border-main-accent dark:border-dark-border'
          )}
        >
          {useTextArea ? (
            <TextArea
              className='w-full resize-none overflow-hidden bg-transparent px-4 py-3 pr-14 text-[15px] leading-6 text-light-primary outline-none placeholder:text-light-secondary dark:text-dark-primary dark:placeholder:text-dark-secondary'
              id={inputId}
              minRows={2}
              onChange={!isHittingInputLimit ? handleChange : undefined}
              onKeyUp={handleKeyboardShortcut}
              placeholder={inputPlaceholder}
              value={slicedInputValue}
            />
          ) : (
            <input
              className='w-full rounded-xl bg-transparent px-4 py-3 pr-14 text-[15px] text-light-primary outline-none placeholder:text-light-secondary dark:text-dark-primary dark:placeholder:text-dark-secondary'
              id={inputId}
              onChange={!isHittingInputLimit ? handleChange : undefined}
              onKeyUp={handleKeyboardShortcut}
              placeholder={inputPlaceholder}
              type={inputType}
              value={slicedInputValue}
            />
          )}
          {inputLimit && (
            <span
              className={cn(
                'pointer-events-none absolute bottom-2 right-3 text-xs tabular-nums text-light-secondary transition-opacity dark:text-dark-secondary',
                errorMessage ? 'opacity-100' : 'opacity-0'
              )}
            >
              {inputLength} / {inputLimit}
            </span>
          )}
        </div>
        {errorMessage && (
          <p className='text-sm text-accent-red'>{errorMessage}</p>
        )}
      </div>
    );

  return (
    <div className='flex flex-col gap-1'>
      <div
        className={cn(
          'relative rounded ring-1 transition-shadow duration-200',
          errorMessage
            ? 'ring-accent-red'
            : `ring-light-line-reply focus-within:ring-2 
                 focus-within:!ring-main-accent dark:ring-dark-border`
        )}
      >
        {useTextArea ? (
          <TextArea
            className='peer mt-6 w-full resize-none overflow-hidden bg-inherit px-3 pb-1
                       placeholder-transparent outline-none transition'
            id={inputId}
            minRows={3}
            placeholder={inputPlaceholder ?? inputId}
            onChange={!isHittingInputLimit ? handleChange : undefined}
            onKeyUp={handleKeyboardShortcut}
            value={slicedInputValue}
          />
        ) : (
          <input
            className='peer mt-6 w-full bg-inherit px-3 pb-1
                       placeholder-transparent outline-none transition'
            id={inputId}
            type={inputType}
            placeholder={inputPlaceholder ?? inputId}
            onChange={!isHittingInputLimit ? handleChange : undefined}
            value={slicedInputValue}
            onKeyUp={handleKeyboardShortcut}
          />
        )}
        <label
          className={cn(
            'group-peer absolute left-3 top-1.5 text-xs font-semibold text-light-secondary dark:text-dark-secondary',
            errorMessage
              ? '!text-accent-red peer-focus:text-accent-red'
              : 'peer-focus:text-main-accent'
          )}
          htmlFor={inputId}
        >
          {label}
        </label>
        {inputLimit && (
          <span
            className={cn(
              `absolute right-3 top-0 translate-y-1 text-sm text-light-secondary transition-opacity 
               duration-200 peer-focus:visible peer-focus:opacity-100 dark:text-dark-secondary`,
              errorMessage ? 'visible opacity-100' : 'invisible opacity-0'
            )}
          >
            {inputLength} / {inputLimit}
          </span>
        )}
      </div>
      {errorMessage && (
        <p className='text-sm text-accent-red'>{errorMessage}</p>
      )}
    </div>
  );
}
