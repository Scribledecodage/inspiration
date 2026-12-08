import cn from 'clsx';
import { MAX_PROFILE_ENTRIES } from '@lib/profile-fields';
import { MaterialIcon } from '@components/ui/material-icon';

type UserEditWebsitesProps = {
  websites: string[];
  onChange: (websites: string[]) => void;
  errorMessage?: string;
};

/* Liens du profil : une ou plusieurs adresses, saisies dans des cases
   pleines. Tant qu'aucun lien n'est ajouté, seule la pastille « Ajouter un
   lien » apparaît, comme dans la référence. */
export function UserEditWebsites({
  websites,
  onChange,
  errorMessage
}: UserEditWebsitesProps): JSX.Element {
  const rows = websites;

  const updateRow = (index: number, value: string): void =>
    onChange(rows.map((row, rowIndex) => (rowIndex === index ? value : row)));

  const removeRow = (index: number): void => {
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  const addRow = (): void => {
    if (rows.length >= MAX_PROFILE_ENTRIES) return;
    onChange([...rows, '']);
  };

  return (
    <div className='flex flex-col gap-2'>
      <span className='text-[15px] font-medium text-light-primary dark:text-dark-primary'>
        Liens
      </span>

      {rows.map((row, index) => (
        <div key={index} className='relative flex items-center'>
          <span className='pointer-events-none absolute left-3 flex items-center text-light-secondary/70 dark:text-dark-secondary/70'>
            <MaterialIcon iconName='link' className='h-4 w-4' />
          </span>

          <input
            type='text'
            inputMode='url'
            spellCheck={false}
            autoComplete='off'
            autoCorrect='off'
            autoCapitalize='off'
            maxLength={100}
            placeholder={index === 0 ? 'https://exemple.com' : 'https://autre-site.com'}
            value={row}
            onChange={(e): void => updateRow(index, e.target.value)}
            aria-label={
              index === 0 ? 'Lien' : `Lien numéro ${index + 1}`
            }
            className={cn(
              'w-full rounded-xl border-0 bg-main-search-background py-3 pr-11 pl-9 text-sm text-light-primary outline-none transition focus:ring-2 focus:ring-main-accent dark:text-dark-primary',
              errorMessage && 'ring-2 ring-accent-red'
            )}
          />

          <button
            type='button'
            onClick={(): void => removeRow(index)}
            title='Retirer ce lien'
            aria-label='Retirer ce lien'
            className='absolute right-2 rounded-full p-1.5 text-light-secondary transition hover:bg-accent-red/10 hover:text-accent-red dark:text-dark-secondary'
          >
            <MaterialIcon iconName='close' className='h-4 w-4' />
          </button>
        </div>
      ))}

      <div className='flex flex-wrap items-center gap-2 pt-0.5'>
        <button
          type='button'
          onClick={addRow}
          disabled={rows.length >= MAX_PROFILE_ENTRIES}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-dashed border-light-line-reply px-3.5 py-2 text-sm text-light-secondary transition hover:border-main-accent hover:text-main-accent dark:border-dark-border dark:text-dark-secondary',
            rows.length >= MAX_PROFILE_ENTRIES &&
              'cursor-not-allowed opacity-50'
          )}
        >
          <MaterialIcon iconName='add' className='h-3.5 w-3.5' />
          <span>Ajouter un lien</span>
        </button>

        {rows.length >= MAX_PROFILE_ENTRIES && (
          <span className='text-[11px] text-light-secondary dark:text-dark-secondary'>
            {MAX_PROFILE_ENTRIES} liens maximum
          </span>
        )}
      </div>

      {errorMessage && (
        <p className='text-sm text-accent-red'>{errorMessage}</p>
      )}
    </div>
  );
}
