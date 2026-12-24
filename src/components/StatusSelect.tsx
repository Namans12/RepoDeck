import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { ProjectStatus } from "../types";

type StatusSelectProps = {
  id?: string;
  label: string;
  className?: string;
  value: ProjectStatus;
  onChange: (status: ProjectStatus) => void;
};

const options: { value: ProjectStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "done", label: "Done" },
];

const menuGap = 8;

/** A dropdown in RepoDeck's own style. The browser's built-in menu can't be themed. */
export const StatusSelect = ({ id, label, className = "", value, onChange }: StatusSelectProps) => {
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value) ?? options[0];

  const placeMenu = () => {
    const button = buttonRef.current;
    const menu = menuRef.current;
    if (!button || !menu) {
      return;
    }

    // The menu is drawn above everything, so a scrolling list can't cut it off.
    const anchor = button.getBoundingClientRect();
    menu.style.minWidth = `${anchor.width}px`;
    menu.style.left = `${anchor.left}px`;
    const fitsBelow = anchor.bottom + menuGap + menu.offsetHeight <= window.innerHeight;
    menu.style.top = `${fitsBelow ? anchor.bottom + menuGap : anchor.top - menuGap - menu.offsetHeight}px`;
    menu.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    const close = () => menuRef.current?.hidePopover();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const choose = (status: ProjectStatus) => {
    menuRef.current?.hidePopover();
    buttonRef.current?.focus();
    if (status !== value) {
      onChange(status);
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'));
    const index = items.indexOf(document.activeElement as HTMLElement);
    const moves: Record<string, number> = {
      ArrowDown: Math.min(index + 1, items.length - 1),
      ArrowUp: Math.max(index - 1, 0),
      Home: 0,
      End: items.length - 1,
    };

    if (event.key in moves) {
      event.preventDefault();
      items[moves[event.key]].focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(options[index].value);
    } else if (event.key === "Escape" || event.key === "Tab") {
      // Close only the menu, not the dialog behind it.
      event.preventDefault();
      event.stopPropagation();
      menuRef.current?.hidePopover();
      buttonRef.current?.focus();
    }
  };

  return (
    <div className={`status-select ${className}`}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        className="status-select__button"
        aria-label={`${label}: ${selected.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        popoverTarget={menuId}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            menuRef.current?.showPopover();
          }
        }}
      >
        <span className={`status-dot status-dot--${selected.value}`}></span>
        {selected.label}
        <svg className="status-select__arrow" viewBox="0 0 12 8" aria-hidden="true">
          <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
        </svg>
      </button>
      <ul
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="listbox"
        aria-label={label}
        className="status-select__menu"
        onToggle={(event) => {
          const isOpen = event.newState === "open";
          setOpen(isOpen);
          if (isOpen) {
            placeMenu();
          }
        }}
        onKeyDown={onMenuKeyDown}
      >
        {options.map((option) => (
          <li
            key={option.value}
            role="option"
            tabIndex={-1}
            aria-selected={option.value === value}
            onClick={() => choose(option.value)}
          >
            <span className={`status-dot status-dot--${option.value}`}></span>
            {option.label}
            <svg className="status-select__tick" viewBox="0 0 12 10" aria-hidden="true">
              <path d="m1.5 5 3 3 6-6.5" />
            </svg>
          </li>
        ))}
      </ul>
    </div>
  );
};
