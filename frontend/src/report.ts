import { confirmAction } from "./confirm";
import {
  Component,
  Input,
  Output,
  EventEmitter,
  ElementRef,
  ViewChild,
  ChangeDetectorRef,
  inject,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Api } from "./api";

async function draft(
  key: string,
  op: "read" | "save" | "clear",
  value?: any,
): Promise<any> {
  const db = await new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("fieldsync", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("reports");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  try {
    return await new Promise((ok, fail) => {
      const tx = db.transaction("reports", "readwrite"),
        store = tx.objectStore("reports");
      const req =
        op === "read"
          ? store.get(key)
          : op === "save"
            ? store.put(value, key)
            : store.delete(key);
      tx.oncomplete = () => ok(req.result);
      tx.onabort = () => fail(tx.error);
    });
  } finally {
    db.close();
  }
}

@Component({
  selector: "fs-report",
  imports: [FormsModule],
  template: `
    <h2>Service report</h2>
    <label
      >Work notes<textarea
        required
        maxlength="3000"
        [(ngModel)]="notes"
      ></textarea>
    </label>
    @if (field === "notes") {
      <strong>{{ error }}</strong>
    }
    <label
      >Photos · 1–3 JPEG or PNG, up to 5 MB each<input
        type="file"
        accept="image/jpeg,image/png"
        multiple
        (change)="pick($event)"
    /></label>
    @for (p of photos; track $index) {
      <p>{{ p.name }}</p>
    }
    @if (field === "photos") {
      <strong>{{ error }}</strong>
    }
    <div class="spread">
      <b>Customer signature</b><button (click)="clear()">Clear</button>
    </div>
    <canvas
      #pad
      width="700"
      height="280"
      (pointerdown)="draw($event, true)"
      (pointermove)="draw($event, false)"
      (pointercancel)="drawing = false"
      (pointerup)="drawing = false"
    ></canvas>
    @if (field === "signature") {
      <strong>{{ error }}</strong>
    }
    <p role="status">{{ message }}</p>
    @if (!field && error) {
      <strong role="alert">{{ error }}</strong>
    }
    <div class="actions">
      <button [disabled]="pending" (click)="save(false)">Save draft</button>
      <button class="primary" [disabled]="pending" (click)="save(true)">
        {{ pending ? "Please wait…" : "Submit & complete" }}
      </button>
    </div>
  `,
})
export class ReportForm {
  @Input() api!: Api;
  @Input() job!: number;
  @Input() owner!: number;
  @Output() done = new EventEmitter<void>();
  @ViewChild("pad") pad!: ElementRef<HTMLCanvasElement>;
  cd = inject(ChangeDetectorRef);
  notes = "";
  photos: File[] = [];
  signed = false;
  drawing = false;
  pending = true;
  error = "";
  field = "";
  message = "Checking this device for drafts…";
  get key() {
    return this.owner + "/" + this.job;
  }
  get canvas() {
    return this.pad.nativeElement;
  }
  async ngAfterViewInit() {
    try {
      const data = await draft(this.key, "read");
      this.message = "Save drafts on a trusted device only.";
      if (data) {
        this.notes = data.notes;
        this.photos = data.photos;
        if (data.signature) {
          const img = await createImageBitmap(data.signature);
          this.canvas.getContext("2d")!.drawImage(img, 0, 0);
          img.close();
          this.signed = true;
        }
        this.message = "Draft restored. Submit again when connected.";
      }
    } catch {
      this.message = "Draft storage unavailable. Keep this window open.";
    } finally {
      this.pending = false;
      this.cd.markForCheck();
    }
  }
  pick(e: Event) {
    this.photos = Array.from((e.target as HTMLInputElement).files || []);
  }
  async clear() {
    if (this.signed && (await confirmAction("Clear signature?"))) {
      this.canvas.getContext("2d")!.clearRect(0, 0, 700, 280);
      this.signed = false;
      this.cd.markForCheck();
    }
  }
  draw(e: PointerEvent, start: boolean) {
    const c = this.canvas,
      g = c.getContext("2d")!,
      r = c.getBoundingClientRect();
    const x = ((e.clientX - r.left) * 700) / r.width,
      y = ((e.clientY - r.top) * 280) / r.height;
    if (start) {
      c.setPointerCapture(e.pointerId);
      this.drawing = true;
      g.beginPath();
      g.moveTo(x, y);
    } else if (this.drawing) {
      g.strokeStyle = "#102942";
      g.lineWidth = 4;
      g.lineCap = "round";
      g.lineTo(x, y);
      g.stroke();
      this.signed = true;
    }
  }
  async save(send: boolean) {
    this.error = this.field = "";
    if (send && !this.notes.trim()) {
      this.field = "notes";
      this.error = "Describe the work.";
      return;
    }
    if (
      (send && !this.photos.length) ||
      this.photos.length > 3 ||
      this.photos.some(
        (p) =>
          p.size > 5000000 || !["image/png", "image/jpeg"].includes(p.type),
      )
    ) {
      this.field = "photos";
      this.error = "Choose 1–3 PNG or JPEG photos up to 5 MB.";
      return;
    }
    if (send && !this.signed) {
      this.field = "signature";
      this.error = "Ask the customer to sign.";
      return;
    }
    if (
      send &&
      !(await confirmAction(
        "Submit report and permanently complete this visit?",
      ))
    )
      return;
    this.pending = true;
    const signature = this.signed
      ? await new Promise<Blob | null>((ok) => this.canvas.toBlob(ok))
      : null;
    try {
      await draft(this.key, "save", {
        notes: this.notes,
        photos: this.photos,
        signature,
      });
      this.message = "Draft saved on this device.";
    } catch {
      this.message = "Local save failed. Keep this window open.";
    }
    try {
      if (send) {
        const body = new FormData();
        body.append("notes", this.notes);
        this.photos.forEach((p) => body.append("photos", p));
        if (signature) body.append("signature", signature, "signature.png");
        await this.api.request("jobs/" + this.job + "/report", "POST", body);
        await draft(this.key, "clear").catch(() =>
          alert("Report delivered. Clear local site data to remove the draft."),
        );
        this.done.emit();
      }
    } catch (e: any) {
      this.field = ["notes", "photos", "signature"].includes(e.field)
        ? e.field
        : "";
      this.error = e.message + " Check the visit status before retrying.";
    } finally {
      this.pending = false;
      this.cd.markForCheck();
    }
  }
}
