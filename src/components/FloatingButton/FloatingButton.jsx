import { FaPlus } from "react-icons/fa";
import styles from "./FloatingButton.module.css";
function FloatingButton({ onClick }) {
  return (
    <button
      className={styles.button}
      onClick={onClick}
      aria-label="Adicionar transação"
    >
      <FaPlus />
    </button>
  );
}
export default FloatingButton;
