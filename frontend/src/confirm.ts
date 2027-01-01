// Native browser prompts can be suppressed by automated previews.
export function confirmAction(message: string): Promise<boolean> {
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-label", "Confirm action");
  const text = document.createElement("p");
  text.textContent = message;
  const buttons = document.createElement("div");
  buttons.className = "actions";
  const cancel = document.createElement("button");
  cancel.textContent = "Cancel";
  cancel.onclick = () => dialog.close("cancel");
  const accept = document.createElement("button");
  accept.textContent = "Confirm";
  accept.className = "primary";
  accept.onclick = () => dialog.close("confirm");
  buttons.append(cancel, accept);
  dialog.append(text, buttons);
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    };
    dialog.showModal();
  });
}
