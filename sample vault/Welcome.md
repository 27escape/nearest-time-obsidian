# Nearest Time: sample vault

A small vault for trying the plugin. Its settings are put back as committed before every release
(`tools/release.sh` does it first), so change them freely while testing.

Try these:

1. Open [[Contoso meeting log]] and type `/now` at the start of an empty line: pick *nearest*, *rounded down* or
   *rounded up*.
2. Run *Nearest Time: Insert time rounded down* from the command palette for a start time, and *rounded up* for an
   end time.
3. In Settings → Nearest Time, set the prefix and suffix to `**` and watch the preview.
4. Type `https://example.com/now` or `/nowhere`: no menu should open.
5. Select a word and insert the time: the word is replaced. Undo once: the word is back.

The test data uses made-up names only (Contoso, Globex, Acme Widgets, Northwind Traders; Sam Taylor, Priya Shah,
Alex Morgan, Jordan Lee).
