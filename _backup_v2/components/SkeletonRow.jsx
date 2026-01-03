/**
 * Skeleton loading row for DataGrid
 * Shows placeholder content while data is loading
 */

export function SkeletonRow({ columnCount = 5 }) {
  return (
    <tr className="skeleton-row">
      <td className="sticky-col select-col">
        <div className="skeleton-cell skeleton-checkbox" />
      </td>
      <td className="sticky-col-2 completeness-col">
        <div className="skeleton-cell skeleton-badge" />
      </td>
      <td className="sticky-col-3 view-col">
        <div className="skeleton-cell skeleton-icon" />
      </td>
      {Array.from({ length: columnCount }).map((_, i) => (
        <td key={i}>
          <div
            className="skeleton-cell"
            style={{
              width: i === 0 ? '120px' : i < 3 ? '80px' : '60px'
            }}
          />
        </td>
      ))}
    </tr>
  )
}

export function SkeletonTable({ rows = 10, columns = 5 }) {
  return (
    <div className="skeleton-table">
      <table className="data-grid">
        <thead>
          <tr>
            <th className="sticky-col select-col">
              <div className="skeleton-cell skeleton-checkbox" />
            </th>
            <th className="sticky-col-2 completeness-col">%</th>
            <th className="sticky-col-3 view-col"></th>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i}>
                <div className="skeleton-cell skeleton-header" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <SkeletonRow key={i} columnCount={columns} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
