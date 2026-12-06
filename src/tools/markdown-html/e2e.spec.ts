import { expect, test } from '../../../e2e/fixtures';

// Playwright's trace recorder injects a script into every frame; the sandboxed preview blocks it
// and Chromium logs that. The page itself adds no scripts to the preview (checked below).
test.use({ allowErrors: [/^Blocked script execution in 'about:srcdoc' because the document's frame is sandboxed/] });

test('markdown-html: both directions, sandboxed preview, options', async ({ page }) => {
  await page.goto('/en/markdown-html/');
  const input = page.getByRole('textbox', { name: 'Markdown or HTML' });
  const out = page.getByRole('textbox', { name: 'Output' });
  await input.fill('# नमस्ते\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n<img src=x onerror=alert(1)> https://example.com');
  await expect(out).toHaveValue('<h1>नमस्ते</h1>\n<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>1</td>\n<td>2</td>\n</tr>\n</tbody>\n</table>\n<p>&lt;img src=x onerror=alert(1)&gt; <a href="https://example.com">https://example.com</a></p>\n');

  const frame = page.locator('iframe.md-preview');
  await expect(frame).toHaveAttribute('sandbox', '');
  // Reaching into the frame would make Playwright inject scripts, which the sandbox (rightly) blocks.
  await expect(frame).toHaveAttribute('srcdoc', /<body dir="auto"><h1>नमस्ते<\/h1>/);
  await expect(frame).not.toHaveAttribute('srcdoc', /<script/i);

  await page.getByText('Complete HTML page').click();
  await expect(out).toHaveValue(/^<!doctype html>\n<html lang="en">[\s\S]*<title>नमस्ते<\/title>/);

  await input.fill('<h2>Título</h2><ul><li>uno</li><li><b>dos</b></li></ul><script>alert(1)</script>');
  await expect(out).toHaveValue('## Título\n\n- uno\n- **dos**\n');
  await expect(frame).toHaveCount(0);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download/ }).click();
  expect((await download).suggestedFilename()).toBe('document.md');
});
