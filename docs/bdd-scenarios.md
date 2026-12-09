# BDD scenarios

These scenarios describe what the program does from the user's point of view.
They were written before any code. The program is finished when every scenario
here passes as an automated test.

Each scenario uses the Given / When / Then form:

- **Given** — the situation before the program runs
- **When** — what the user does
- **Then** — what the user should see

Only behaviour a user can see belongs here. The detailed rules, such as how a
cell like `1.485 m (4 ft 10+1⁄4 in)[1]` is read as a number, are covered by
unit tests, not by scenarios.

## Feature: plot a numeric column from a table on a web page

As someone looking at a web page with a table of figures,
I want a graph of one numeric column saved as an image,
so that I can see how the values change without reading every row.

### There is something to plot

```gherkin
Scenario: A graph is saved as an image file
  Given a page with a table whose numeric column is headed "Mark"
  When I run the program with the page's URL
  Then one PNG image is saved in the current folder
  And the image is named after the column and the time it was made,
    like "Mark - 20261207-143005.png"
  And I am told that the "Mark" column was plotted
  And I am told where the image was saved
```

### There is nothing to plot

In each of these scenarios the program stops with an error, and it must not
leave an image file behind. A user who finds an image would assume the program
had worked.

```gherkin
Scenario: The page has no table
  Given a page with no table
  When I run the program with the page's URL
  Then I see an error saying no table was found
  And no image file is saved

Scenario: The table has no numeric column
  Given a page whose only table contains only text
  When I run the program with the page's URL
  Then I see an error saying no numeric column was found
  And I am told that columns of years or row numbers are not plotted
  And no image file is saved

Scenario: The input is not a URL
  Given the text "not a url"
  When I run the program with that text
  Then I see an error saying it is not a valid URL
  And no image file is saved

Scenario: The page does not exist
  Given a URL that answers with "404 Not Found"
  When I run the program with that URL
  Then I see an error that includes the status code 404
  And no image file is saved

Scenario: No URL is given
  Given nothing to pass to the program
  When I run the program without a URL
  Then I am shown how to run it
  And no image file is saved
```

## How these scenarios are automated

- Each scenario is one automated test with the same name, so a failing test
  names the behaviour that broke.
- The tests run the real program as a user would: with `npm start`, the
  command the README gives, started in a folder of its own. They check what
  the program prints, its exit code, and the file it saves. Each test starts
  in an empty folder, so "no image file is saved" means the folder is still
  empty afterwards.
- The tests use small HTML pages saved in this repository, served over local
  HTTP. They do not use live Wikipedia, because its pages change over time and
  need a network connection, which would make the tests unreliable.
