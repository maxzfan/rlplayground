export function validName(value) {
  return (
    typeof value === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{1,15}$/.test(value) &&
    value.trim() === value
  )
}
