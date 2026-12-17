// Validering af artikeldata. Bruges ved redigering og oprettelse.
export function validateArticleInput(input, { requireVersion = false } = {}) {
  const fail = (message) => ({ error: message });

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return fail("Ugyldige artikeloplysninger");
  }

  const { title, description, body, published, sources, expectedUpdatedAt } = input;

  if (typeof title !== "string" || !title.trim() || title.trim().length > 300) {
    return fail("Titlen skal indeholde mellem 1 og 300 tegn");
  }

  if (
    description !== null &&
    description !== undefined &&
    (typeof description !== "string" || description.length > 2000)
  ) {
    return fail("Beskrivelsen må højst være 2000 tegn");
  }

  if (typeof body !== "string" || !body.trim() || Buffer.byteLength(body, "utf8") > 60000) {
    return fail("Artiklen skal indeholde tekst og må højst fylde 60 KB");
  }

  if (typeof published !== "boolean") {
    return fail("Artiklens publiceringsstatus er ugyldig");
  }

  if (!Array.isArray(sources) || sources.length > 50) {
    return fail("Der kan højst tilføjes 50 kilder");
  }

  const validSources = [];
  const seenUrls = new Set();

  for (const source of sources) {
    if (
      !source ||
      typeof source.title !== "string" ||
      !source.title.trim() ||
      source.title.trim().length > 300 ||
      typeof source.url !== "string" ||
      source.url.trim().length > 2048
    ) {
      return fail("Hver kilde skal have en gyldig titel og URL");
    }

    const url = source.url.trim();

    try {
      const parsed = new URL(url);

      if (
        !/^https?:\/\//i.test(url) ||
        !["http:", "https:"].includes(parsed.protocol) ||
        !parsed.hostname ||
        parsed.username ||
        parsed.password
      ) {
        return fail("Kilder skal være gyldige HTTP- eller HTTPS-links uden loginoplysninger");
      }
    } catch {
      return fail("En af kildernes URL'er er ugyldig");
    }

    if (seenUrls.has(url)) {
      return fail("Den samme kilde må kun tilføjes én gang");
    }

    seenUrls.add(url);
    validSources.push({ title: source.title.trim(), url });
  }

  let version = null;

  if (requireVersion) {
    if (typeof expectedUpdatedAt !== "string") {
      return fail("Artiklens version mangler");
    }

    version = new Date(expectedUpdatedAt);
    if (!Number.isFinite(version.getTime())) {
      return fail("Artiklens version er ugyldig");
    }
  }

  return {
    data: {
      title: title.trim(),
      description: typeof description === "string" ? description.trim() || null : null,
      body,
      published,
      sources: validSources,
      expectedUpdatedAt: version,
    },
  };
}