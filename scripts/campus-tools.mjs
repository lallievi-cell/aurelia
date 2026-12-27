import assert from "node:assert/strict";

/** Mobile starts with both trays closed. Exercise the same entry points as a player. */
export async function revealTools(page,kind="camera"){
  const button=page.getByTestId(kind+"-toggle");
  await button.waitFor({state:"attached"});
  if(await button.isVisible() && await button.getAttribute("aria-expanded")==="false"){
    await button.click();
    assert.equal(await button.getAttribute("aria-expanded"),"true");
  }
}
