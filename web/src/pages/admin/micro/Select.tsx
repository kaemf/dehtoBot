import { useState } from "react";
import "./select/style.css";
import { UserInterface } from "./interface";

export default function SelectField({ label = "Тема", name = "theme", options = [] }: { label: string; name: string; options: UserInterface[] }) {
  const [selected, setSelected] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelected(e.target.value);
  };

  return (
    <label className="custom-select">
      <select name={name} value={selected} onChange={handleChange}>
        <option value="" disabled hidden>
          {label}
        </option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.name}>
            {opt.name}
          </option>
        ))}
      </select>
    </label>
  );
}
