export function formatName(name) {
  return name
    .trim()
    .toLocaleLowerCase("da-DK")
    .replace(
      /(^|[\s'-])([\p{L}])/gu,
      (_, separator, letter) =>
        `${separator}${letter.toLocaleUpperCase("da-DK")}`,
    );
}
