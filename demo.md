# Markdown Editor demo
 
This file shows everything the editor supports. Open it in the app (☰ → **Open…**) and try the features as you read. Each section says what to tap.
 
## Contents
 
* [Moving around](#moving-around)
* [Text formatting](#text-formatting)
* [Lists and tasks](#lists-and-tasks)
* [Links and labels](#demo-links)
* [Tables](#tables)
* [Code](#code)
* [Math](#math)
* [Diagrams](#diagrams)
* [Quotes, rules and HTML](#quotes-rules-and-html)
* [Files and drafts](files-and-drafts)
 
## Moving around
 
<a name="moving-around"></a>
 
The three buttons at the top switch between **TOC**, **Edit** and **Preview**. Your place in the text is kept when you switch.
 
### The table of contents
 
The **TOC** lists the headers of this file, three levels deep. Tap an entry to read that section in Preview; double-tap it to edit it.
 
### Header jumps
 
Double-tap a header in **Preview** to edit that spot. Double-tap a header line (one starting with `#`) in **Edit** to see it in Preview. Try it on the header just above.
 
#### A fourth-level header
 
Headers below level 3, like this one, are shown in Preview but left out of the TOC.
 
Setext headers work too
-----------------------
 
The line of dashes under a line of text also makes a header.
 
## Text formatting
 
<a name="text-formatting"></a>
 
You can write **bold**, *italic*, ***bold italic***, ~~strikethrough~~ and `inline code`.
A line break needs two spaces at the end of the line,  
like here, or an empty line for a new paragraph.
 
## Lists and tasks
 
<a name="lists-and-tasks"></a>
 
1. Numbered lists
2. count by themselves
   - and can hold
   - nested bullet lists
 
### Task list
 
Tap a box in Preview: the `[ ]` in the file becomes `[x]`, and the file is marked as changed.
 
- [x] Open the demo
- [ ] Tick this box in Preview
- [ ] Find the change in Edit
 
## Links and labels
 
<a name="demo-links"></a>
 
### Links inside the document
 
The list under [Contents](#contents) is made of links to **labels**. A label is placed with `<a name="label-name"></a>` and shows in Preview as a small red tag.
 
- In **Preview**, tap a link to jump to its label, then tap the label's tag to come back to the link you used.
- In **Edit**, double-tap a link to jump to the label line, and double-tap the label line to jump back.
 
After a jump, the header of the section you land in is at the top of the screen.
 
A link can also point at a header by its name, without a label: [go to Tables](#tables). The `#` is optional, so [Files and drafts](files-and-drafts) works as well.
 
A link to a label that does not exist shows a message instead of leaving the document: [missing label](#no-such-label).
 
### Web links
 
Links with a web address open in a new browser tab: [CommonMark](https://commonmark.org). Addresses typed with backslashes work too: [example](https:\\www.example.com).
 
## Tables
 
<a name="tables"></a>
 
| Feature | Where | How |
|---|:---:|---:|
| Jump to a header | Preview | double-tap |
| Jump to a label | Preview | tap the link |
| Back to the link | Preview | tap the label's tag |
| Tick a task | Preview | tap the box |
 
Wide tables scroll sideways on a phone.
 
## Code
 
<a name="code"></a>
 
Fenced code blocks are coloured by language:
 
```python
def greet(name: str) -> str:
    # say hello
    return f"Hello, {name}!"
```
 
```js
const total = [1, 2, 3].reduce((a, b) => a + b, 0);
console.log(`total = ${total}`);
```
 
A block without a language stays plain:
 
```
# not a header: lines inside code blocks are left alone
```
 
## Math
 
<a name="math"></a>
 
Inline math sits in the text, like $E = mc^2$ or $a^2 + b^2 = c^2$. Prices such as $5 and $10 are left alone.
 
A display formula gets its own line:
 
$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$
 
## Diagrams
 
<a name="diagrams"></a>
 
A `mermaid` code block becomes a diagram:
 
```mermaid
graph LR
  A[Open file] --> B{Edit or read?}
  B -->|Edit| C[Edit view]
  B -->|Read| D[Preview]
  C --> E[Save]
```

Use `<br/>` inside a label to break it onto several lines:

```mermaid
sequenceDiagram
  participant P as Phone<br/>(editor)
  participant F as File<br/>(storage or cloud)
  P->>F: Open…<br/>pick a file
  F-->>P: Markdown text
  Note over P: edit,<br/>preview, jump
  P->>F: Save<br/>same location
```
 
## Quotes, rules and HTML
 
<a name="quotes-rules-and-html"></a>
 
> A quote is marked with `>` at the start of the line.
>
> It can span several paragraphs.
 
A horizontal rule:
 
---
 
Simple HTML is allowed, for example keys: press <kbd>Ctrl</kbd> + <kbd>S</kbd> to save on a computer.
 
Images show inline: ![small red dot](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiIGZpbGw9IiNhODFhMzIiLz48L3N2Zz4=)
 
## Files and drafts
 
<a name="files-and-drafts"></a>
 
Everything below happens in the ☰ menu:
 
- **New** starts an empty file. What you type is kept as a draft, even if you close the app.
- **Open…** picks a file from the phone or a cloud folder through Android's file picker. A file opens on its TOC.
- **Save as…** asks where to save; after that, **Save** writes to the same file.
- **Recent** lists the files you opened or saved lately – tap one to open it again.
 
A dot on the ☰ button means there are unsaved changes.
 
[Back to the contents](#contents)
 
