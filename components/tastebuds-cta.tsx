const TASTEBUDS_URL = "https://tastebudsai.com";

export function TastebudsCta() {
  return (
    <footer className="border-t border-border bg-muted/30 py-6">
      <div className="mx-auto max-w-4xl px-4 text-center text-sm text-muted-foreground sm:px-6">
        From the maker of{" "}
        <a
          href={TASTEBUDS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
        >
          Tastebuds AI
        </a>{" "}
        — full recipe generation, launching Feb 16.{" "}
        <a
          href={TASTEBUDS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-primary"
        >
          Coming soon
        </a>
      </div>
    </footer>
  );
}
