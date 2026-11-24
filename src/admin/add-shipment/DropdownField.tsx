import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "../../components/ui/select";

interface DropdownFieldProps {
  item: {
    label: string;
    name: string;
    fieldType: string;
    options: string[];
    required?: boolean;
    column?: number;
    icon?: string;
  };
  defaultValue: string;
  handleInputChange: (name: string, value: string) => void;
  id?: string;
  /** Display text for an option (stored value stays unchanged). */
  formatOption?: (option: string) => string;
}

const DropdownField: React.FC<DropdownFieldProps> = ({ item, handleInputChange, defaultValue, id, formatOption }) => {
  return (
    <Select required={item.required} defaultValue={defaultValue} onValueChange={(value) => handleInputChange(item.name, value)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={`Choisir : ${item.label}`} />
      </SelectTrigger>
      <SelectContent>
        {item.options?.length > 0 ? (
          item.options.map((option, index) => (
            <SelectItem value={option} key={index}>
              {formatOption ? formatOption(option) : option}
            </SelectItem>
          ))
        ) : (
          <SelectItem value="none" disabled>
            Aucune option disponible
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
};

export default DropdownField;
