import { useState, useRef, useEffect } from 'react';
import { Search, Check, ChevronDown, Loader2 } from 'lucide-react';

export function Combobox({
  items = [],
  value,
  onChange,
  placeholder = 'Search...',
  labelKey = 'label',
  valueKey = 'value',
  subtitleKey = 'subtitle',
  loading = false,
  onSearch = null,
  externalQuery,
}) {
  const [query, setQuery] = useState(externalQuery || '');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (externalQuery !== undefined) {
      setQuery(externalQuery);
    }
  }, [externalQuery]);

  useEffect(() => {
    if (isOpen) {
      searchInputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const q = e.target.value;
    setQuery(q);
    setIsOpen(true);
    if (onSearch) {
      onSearch(q);
    }
  };

  const filteredItems = onSearch
    ? items
    : items.filter((item) => {
        const text = `${item[labelKey]} ${item[subtitleKey] || ''}`.toLowerCase();
        return text.includes(query.toLowerCase());
      });

  const selectedItem = items.find((i) => i[valueKey] === value);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left bg-white dark:bg-surface-card border border-border rounded-xl px-3.5 py-2.5 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
      >
        <span className="flex-1 truncate">
          {selectedItem ? (
            <span className="font-medium text-content">
              {selectedItem[labelKey]}{' '}
              {selectedItem[subtitleKey] && (
                <span className="text-xs text-content-muted">({selectedItem[subtitleKey]})</span>
              )}
            </span>
          ) : (
            <span className="text-content-muted">{placeholder}</span>
          )}
        </span>
        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute top-full left-0 right-0 mt-1 z-30 bg-white dark:bg-surface-card border border-border rounded-xl shadow-xl overflow-hidden max-h-60 flex flex-col"
        >
          <div className="p-2 border-b border-border flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={handleInputChange}
              placeholder="Type to filter..."
              aria-label="Filter items"
              className="w-full bg-transparent text-sm text-content outline-none"
            />
            {loading && <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />}
          </div>

          <div className="overflow-y-auto flex-1 p-1">
            {filteredItems.length === 0 ? (
              <div className="p-3 text-center text-xs text-content-muted">
                No matching records found.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSelected = item[valueKey] === value;
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    key={item[valueKey]}
                    onClick={() => {
                      onChange(item[valueKey], item);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-semibold'
                        : 'text-content hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-mono text-xs">{item[labelKey]}</div>
                      {item[subtitleKey] && (
                        <div className="text-xs text-content-muted">{item[subtitleKey]}</div>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-amber-500" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
