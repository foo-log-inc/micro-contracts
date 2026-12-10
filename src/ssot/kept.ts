/**
 * The results of the documents read last, by the JSON text of the document: the generators of a run read the same
 * document in turn. A document is keyed by its content, so a document changed in place is read anew; a result that
 * fails is not kept.
 */
export class KeptByText<T> {
  private readonly results = new Map<string, Promise<T>>();

  /** Keep at most `limit` results: the oldest is dropped first. */
  constructor(private readonly limit: number) {}

  /** Whether a result for the document whose JSON text is `text` is kept. */
  has(text: string): boolean {
    return this.results.has(text);
  }

  /** The result for the document whose JSON text is `text`, kept, or made by `make` and kept. */
  of(text: string, make: () => Promise<T>): Promise<T> {
    return this.results.get(text) ?? this.keep(text, make());
  }

  /** Keep `result` as the result for the document whose JSON text is `text`. */
  keep(text: string, result: Promise<T>): Promise<T> {
    result.catch(() => this.results.delete(text));
    this.results.set(text, result);
    if (this.results.size > this.limit) this.results.delete(this.results.keys().next().value!);
    return result;
  }
}
