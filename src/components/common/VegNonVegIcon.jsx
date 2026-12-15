
export function VegNonVegIcon({ isVeg = true }) {
  return (
    <span
      title={isVeg ? 'Pure Veg' : 'Non-Veg'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-[3px] border shrink-0 bg-white ${
        isVeg ? 'border-green-600' : 'border-red-600'
      }`}
    >
      <span className={`w-2 h-2 rounded-full ${isVeg ? 'bg-green-600' : 'bg-red-600'}`} />
    </span>
  );
}
