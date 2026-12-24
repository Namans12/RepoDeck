type AccountSwitchProps = {
  accounts: string[];
  /** The chosen account, or null for all of them. */
  value: string | null;
  onChange: (account: string | null) => void;
};

export const AccountSwitch = ({ accounts, value, onChange }: AccountSwitchProps) => (
  <div className="account-switch" id="account-switch" role="group" aria-label="Show repos from">
    {[null, ...accounts].map((account) => (
      <button key={account ?? ""} type="button" aria-pressed={account === value} onClick={() => onChange(account)}>
        {account ?? "All"}
      </button>
    ))}
  </div>
);
