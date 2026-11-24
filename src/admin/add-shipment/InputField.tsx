import { Input } from "../../components/ui/input";

interface InputFieldProps {
  handleInputChange: (name: string, value: string | number) => void;
  item: {
    name: string;
    fieldType: string;
    placeholder?: string;
    required?: boolean;
    label?: string;
    min?: number;
    max?: number;
  };
  defaultValue?: string;
  id?: string;
  /** Unit shown inside the field (e.g. "lbs"). */
  unit?: string;
  mono?: boolean;
}

const InputField = ({ handleInputChange, item, defaultValue, id, unit, mono }: InputFieldProps) => {
  const isNumber = item?.fieldType === "number";
  return (
    <Input
      id={id}
      defaultValue={defaultValue ? defaultValue : ""}
      type={item?.fieldType}
      name={item?.name}
      required={item?.required}
      inputMode={isNumber ? "decimal" : undefined}
      step={isNumber ? "any" : undefined}
      min={isNumber ? 0 : undefined}
      autoComplete="off"
      spellCheck={false}
      className={mono ? "code-zero font-mono" : undefined}
      trailing={unit ? <span className="pr-2.5 text-[13px] text-ink-3">{unit}</span> : undefined}
      onChange={(e) => handleInputChange(e.target.name, e.target.value)}
    />
  );
};

export default InputField;
