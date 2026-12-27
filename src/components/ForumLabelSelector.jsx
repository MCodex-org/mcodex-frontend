// Keep the same theme and five-label limit in the composer and moderation panel.
const ForumLabelSelector = ({ labels, selected, onChange, disabled = false }) => (
  <div className="flex flex-wrap gap-2">
    {labels.map(label => {
      const checked = selected.includes(label.id);
      return (
        <label key={label.id} title={label.description}
          className={`btn btn-sm rounded-full has-disabled:opacity-50 has-disabled:cursor-not-allowed ${
            checked ? "btn-primary btn-soft" : "bg-base-100 text-base-content border-base-content/20 hover:bg-base-200"
          }`}>
          <input type="checkbox" className="checkbox checkbox-xs checkbox-primary"
            checked={checked} disabled={disabled || (!checked && selected.length >= 5)}
            onChange={() => onChange(checked ? selected.filter(id => id !== label.id) : [...selected, label.id])} />
          {label.name}
        </label>
      );
    })}
  </div>
);

export default ForumLabelSelector;
