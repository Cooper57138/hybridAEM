export default function ProductTile({ sku, name, price }) {
  return (
    <div className="cmp-producttile__inner">
      <div className="cmp-producttile__name">{name}</div>
      {sku && <div className="cmp-producttile__sku">SKU: {sku}</div>}
      <div className="cmp-producttile__price">${price}</div>
    </div>
  );
}
