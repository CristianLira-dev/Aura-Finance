import React from 'react';
import { FaPlus } from 'react-icons/fa';

function FloatingButton({ onClick }) {
  return (
    <button className="floating-btn" onClick={onClick}>
      <FaPlus />
    </button>
  );
}

export default FloatingButton;