import { Icon } from './icon'

export function SearchField({ name, defaultValue, placeholder }: { name: string; defaultValue?: string; placeholder?: string }) {
  return (
    <div className="search-field">
      <Icon name="search" size={17} className="icon" />
      <input name={name} type="search" defaultValue={defaultValue} placeholder={placeholder} aria-label={placeholder ?? 'Search'} />
    </div>
  )
}