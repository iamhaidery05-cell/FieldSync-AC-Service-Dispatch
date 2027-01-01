import { Component, ChangeDetectorRef, inject } from "@angular/core";
import { confirmAction } from "./confirm";
import { DatePipe } from "@angular/common";
import { bootstrapApplication } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import { Api } from "./api";
import {
  fields,
  icons,
  labels,
  offset,
  singular,
  statuses,
  today,
} from "./fields";
import { Tracking, drawMap } from "./tracking";
import { ReportForm } from "./report";

@Component({
  selector: "fs-app",
  imports: [FormsModule, DatePipe, ReportForm],
  templateUrl: "./app.html",
})
class App extends Api {
  cd = inject(ChangeDetectorRef);
  labels = labels;
  icons = icons;
  fields = fields;
  singular = singular;
  statuses = statuses;
  login = "";
  password = "";
  user: any;
  page = "dashboard";
  menu = false;
  rows: any[] = [];
  lists: Record<string, any[]> = {};
  stats: any = {};
  duty: any;
  upcoming: any[] = [];
  visitWarning = "";
  date = today();
  week = false;
  allVisits = false;
  filter = "";
  staff = "";
  search = "";
  busy = false;
  saving = false;
  error = "";
  feedback = "";
  issue = "";
  bad = "";
  modal = "";
  model: any = {};
  history: any[] = [];
  report: any;
  private timeout: any;
  private timer: any;
  private epoch = 0;
  private removeMap?: () => void;
  gps = new Tracking(this, () => this.cd.markForCheck());
  get mobile() {
    return this.user?.role === "Field Staff";
  }
  get nav() {
    return this.mobile
      ? ["today"]
      : [
          "dashboard",
          "schedule",
          "jobs",
          "tracking",
          ...(this.user.role === "Administrator" ? ["users"] : []),
          "customers",
          "sites",
        ];
  }
  get directory() {
    return ["customers", "sites", "users"].includes(this.page);
  }
  get shown() {
    return this.rows.filter((row) =>
      Object.values(row)
        .join(" ")
        .toLowerCase()
        .includes(this.search.toLowerCase().trim()),
    );
  }
  get metrics() {
    return [
      ["completed", "Completed today"],
      ["started", "In progress"],
      ["overdue", "Overdue"],
      ["unassigned", "Unassigned"],
    ];
  }
  get bars() {
    return [
      ["assigned", "Assigned"],
      ["started", "Started"],
      ["finished", "Completed"],
      ["failed", "Failed"],
      ["unassigned", "Unassigned"],
    ];
  }
  width(key: string) {
    return (
      (100 * this.stats[key]) /
      Math.max(1, ...this.bars.map(([k]) => this.stats[k]))
    );
  }
  notify(msg: string) {
    clearTimeout(this.timeout);
    this.feedback = msg;
    this.timeout = setTimeout(() => {
      this.feedback = "";
      this.cd.markForCheck();
    }, 4000);
  }
  async action(fn: () => Promise<void>) {
    if (this.saving) return;
    this.issue = this.bad = "";
    this.saving = true;
    try {
      await fn();
    } catch (e: any) {
      this.issue = e.message || "Connection lost. Retry.";
      this.bad = e.field || "";
      if (e.status === 401 && this.user) this.reset();
    } finally {
      this.saving = false;
      this.cd.markForCheck();
    }
  }
  signIn() {
    if (!this.login || !this.password) return;
    this.action(async () => {
      this.user = await this.request("login", "POST", {
        login: this.login,
        password: this.password,
      });
      this.token = this.user.token;
      this.password = "";
      if (this.mobile) {
        this.duty = null;
        this.gps.stop();
      }
      await this.go(this.mobile ? "today" : "dashboard");
    });
  }
  reset() {
    this.epoch++;
    this.gps.stop();
    clearInterval(this.timer);
    this.removeMap?.();
    this.user = null;
    this.token = "";
    this.rows = [];
    this.lists = {};
    this.modal = "";
    this.duty = null;
    this.upcoming = [];
    this.allVisits = false;
    this.staff = this.search = this.filter = this.feedback = this.error = "";
    this.model = {};
    this.report = null;
  }
  async logout() {
    if (this.duty?.active && !(await confirmAction("End duty and sign out?")))
      return;
    this.action(async () => {
      this.gps.stop();
      if (this.duty?.active) await this.request("duty/end", "POST");
      this.reset();
    });
  }
  async go(page: string, status = "") {
    this.filter = this.search = this.staff = this.issue = "";
    this.menu = false;
    this.filter = status;
    this.page = page;
    this.date = today();
    this.week = false;
    await this.load();
  }
  async refreshVisits(n: number) {
    if (n !== this.epoch || this.modal || this.saving || document.hidden)
      return;
    try {
      const data = await this.request(
        "jobs" + (this.allVisits ? "" : "?from=" + today()),
      );
      const ongoing = this.allVisits
        ? []
        : await this.request("jobs?status=Started");
      if (n !== this.epoch || this.modal || this.saving) return;
      this.splitVisits(data, ongoing);
      this.visitWarning = "";
    } catch {
      if (n !== this.epoch) return;
      this.visitWarning =
        "Could not update visits. Showing the last saved list. Tap refresh to retry.";
    }
    this.cd.markForCheck();
  }
  splitVisits(data: any[], ongoing: any[]) {
    const day = today();
    this.upcoming = this.allVisits
      ? []
      : data.filter((r) => r.workDate > day && r.status === "Assigned");
    const current = this.allVisits
      ? data
      : data.filter((r) => r.workDate === day);
    this.rows = [
      ...ongoing.filter((r) => !current.some((c) => c.id === r.id)),
      ...current,
    ];
  }
  async load() {
    const n = ++this.epoch;
    this.busy = true;
    this.error = "";
    clearInterval(this.timer);
    this.removeMap?.();
    const page = this.page;
    try {
      const lists: Record<string, any[]> = {};
      let rows: any[] = [],
        stats: any = {},
        duty: any,
        ongoing: any[] = [];
      if (this.directory) {
        rows = await this.request(page);
        if (page === "sites")
          lists["customers"] = await this.request("customers");
      } else if (page === "tracking") {
        rows = await this.request("positions");
      } else {
        const params = new URLSearchParams();
        if (page !== "jobs" && !(page === "today" && this.allVisits)) {
          const date = page === "schedule" ? this.date : today();
          if (!date) throw Error("Choose a date.");
          params.set("from", date);
          if (page !== "today")
            params.set(
              "to",
              offset(date, this.week && page === "schedule" ? 6 : 0),
            );
        }
        if (this.filter) params.set("status", this.filter);
        if (this.staff && this.filter !== "Created")
          params.set("staffId", this.staff);
        rows = await this.request("jobs?" + params);
        if (this.mobile) {
          duty = await this.request("duty");
          if (!this.allVisits)
            ongoing = await this.request("jobs?status=Started");
        } else {
          lists["users"] = (await this.request("users")).filter(
            (u: any) => u.role === "Field Staff" && u.active,
          );
          if (page === "jobs") lists["sites"] = await this.request("sites");
          if (page === "dashboard") stats = await this.request("dashboard");
        }
      }
      if (n !== this.epoch) return;
      this.rows = rows;
      this.stats = stats;
      this.lists = lists;
      if (duty) {
        this.splitVisits(rows, ongoing);
        this.visitWarning = "";
        this.timer = setInterval(() => this.refreshVisits(n), 30000);
        this.duty = duty;
        if (!duty.active) this.gps.stop();
      }
      this.busy = false;
      this.cd.detectChanges();
      if (page === "tracking") {
        this.removeMap = drawMap(rows);
        this.timer = setInterval(() => this.refreshMap(n), 20000);
      }
    } catch (e: any) {
      if (n === this.epoch) {
        this.error = e.message;
        if (e.status === 401) {
          this.reset();
          this.issue = e.message;
        }
      }
    } finally {
      if (n === this.epoch) {
        this.busy = false;
        this.cd.markForCheck();
      }
    }
  }
  async refreshMap(n: number) {
    try {
      const rows = await this.request("positions");
      if (n === this.epoch) {
        this.rows = rows;
        this.removeMap?.();
        this.removeMap = drawMap(rows);
        this.cd.markForCheck();
      }
    } catch {
      if (n === this.epoch) {
        clearInterval(this.timer);
        this.error = "Live refresh failed. Retry to see current locations.";
        this.cd.markForCheck();
      }
    }
  }
  async toggleDuty() {
    if (
      this.duty.active &&
      !(await confirmAction("Stop sharing your location and end duty?"))
    )
      return;
    this.action(async () => {
      const ending = this.duty.active;
      this.gps.stop();
      this.duty = await this.request(
        "duty/" + (ending ? "end" : "start"),
        "POST",
      );
      if (this.duty.active) this.gps.start(this.duty.ends);
      this.notify(ending ? "Duty ended" : "Duty started");
    });
  }
  open(kind: string, row?: any) {
    this.issue = this.bad = "";
    this.modal = kind;
    if (kind === "revisit")
      row = {
        ...row,
        workDate: offset(today(), 1),
        staffId: this.lists["users"].some((u) => u.id === row.staffId)
          ? row.staffId
          : undefined,
      };
    this.model = row
      ? { ...row }
      : {
          active: true,
          role: "Field Staff",
          priority: "Normal",
          workDate: this.date,
        };
    this.cd.detectChanges();
    const dialog = document.querySelector("dialog");
    if (dialog && !dialog.open) dialog.showModal();
  }
  hasField() {
    return this.fields[this.modal]?.some(
      (f) => f.key.toLowerCase() === this.bad.toLowerCase(),
    );
  }
  async dismiss() {
    if (this.saving) return;
    if (
      this.modal === "report" &&
      !(await confirmAction(
        "Close report? Unsaved changes will be lost. Saved drafts will remain.",
      ))
    )
      return;
    this.close();
  }
  close() {
    this.modal = "";
    this.cd.markForCheck();
    this.issue = this.bad = "";
    this.report = null;
    this.history = [];
  }
  details(row: any) {
    this.action(async () => {
      const path = "jobs/" + row.id;
      const job = await this.request(path);
      this.history = await this.request(path + "/history");
      this.report =
        job.status === "Completed"
          ? await this.request(path + "/report")
          : null;
      this.open("detail", job);
    });
  }
  async success(msg: string) {
    this.close();
    this.notify(msg);
    await this.load();
  }
  async save() {
    const m = this.model,
      k = this.modal;
    if ((k === "jobs" || k === "revisit") && m.endTime <= m.startTime) {
      this.bad = "endTime";
      this.issue = "End must follow start.";
      return;
    }
    if (k === "fail" && !(await confirmAction("Mark this visit as failed?")))
      return;
    if (
      k === "assign" &&
      !(await confirmAction(
        `Assign “${m.title}” to ${this.lists["users"].find((u) => u.id === m.staffId)?.name}? This locks the schedule.`,
      ))
    )
      return;
    if (
      k === "users" &&
      m.id &&
      !m.active &&
      !(await confirmAction("Deactivate this account?"))
    )
      return;
    this.action(async () => {
      if (k === "revisit") {
        const { staffId, workDate, startTime, endTime } = m;
        if (
          !(await confirmAction(
            "Schedule and assign the revisit for " +
              workDate +
              " at " +
              startTime +
              "?",
          ))
        )
          return;
        const visit = await this.request("jobs/" + m.id + "/revisit", "POST", {
          staffId,
          workDate,
          startTime,
          endTime,
        });
        await this.success(
          "Revisit #" + visit.id + " assigned for " + workDate,
        );
        return;
      }
      if (k === "assign" || k === "fail")
        await this.request(
          "jobs/" + m.id + "/" + k,
          "POST",
          k === "assign"
            ? { staffId: m.staffId, version: m.version }
            : { reason: m.reason },
        );
      else
        await this.request(
          k + (m.id ? "/" + m.id : ""),
          m.id ? "PUT" : "POST",
          m,
        );
      await this.success(
        k === "assign"
          ? "Visit assigned"
          : k === "fail"
            ? "Failure recorded"
            : "Saved successfully",
      );
    });
  }
  async archive(row: any) {
    if (await confirmAction("Archive this " + singular[this.page] + "?"))
      this.action(async () => {
        await this.request(this.page + "/" + row.id, "DELETE");
        await this.success("Record archived");
      });
  }
  start() {
    this.action(async () => {
      await this.request("jobs/" + this.model.id + "/start", "POST");
      await this.success("Visit started");
    });
  }
}
bootstrapApplication(App);
