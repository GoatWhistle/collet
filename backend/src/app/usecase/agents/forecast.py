from app.domain.forecast import hour_gaps
from app.domain.part import PartTask
from app.domain.question import Question
from app.domain.reference import Machine, Reading
from app.domain.report import ForecastReport
from app.usecase.dto import MachineHistory, StoredModel
from app.usecase.forecast import predict_risks


class ForecastAgent:
    name = "forecast"

    def run(
        self,
        stored: StoredModel,
        history: MachineHistory,
        extra: tuple[Reading, ...],
        task: PartTask,
        machines: tuple[Machine, ...],
    ) -> tuple[ForecastReport, tuple[Question, ...]]:
        readings = (*history.readings, *extra)
        notes: list[str] = []
        gaps: tuple[str, ...] = ()
        if extra:
            joint = min(r.taken_at for r in extra)
            gaps = hour_gaps(readings, joint)
            notes.append(f"extra_readings:{len(extra)} from {joint.isoformat()}")
            if gaps:
                notes.append(
                    "operating_hours_reset:"
                    + ",".join(gaps)
                    + " (model does not use operating_hours; gap recorded, no correction needed)"
                )
        listed = {m.machine_id for m in machines}
        risks = tuple(
            r
            for r in predict_risks(stored, readings, task.forecast_at, task.horizon_h)
            if r.machine_id in listed
        )
        machining = {m.machine_id for m in machines if m.tool_slots > 0}
        missing = sorted(machining - {r.machine_id for r in risks})
        questions = [
            Question(
                topic="forecast_missing",
                operation_id=None,
                text=f"Нет показаний станка {machine_id} до {task.forecast_at:%d.%m.%Y %H:%M}; "
                "риск не рассчитан.",
            )
            for machine_id in missing
        ]
        stale = [
            r.machine_id
            for r in risks
            if r.last_reading_at is not None
            and (task.forecast_at - r.last_reading_at).total_seconds() > 6 * 3600
        ]
        if stale:
            notes.append("stale_readings:" + ",".join(stale))
        metrics = stored.metrics
        day_ahead = metrics.day_ahead
        report = ForecastReport(
            model_version=stored.version,
            metric_name=metrics.metric_name,
            metric_value=metrics.metric_value,
            baseline_value=metrics.baseline_value,
            test_period=metrics.test_period,
            risks=risks,
            hour_gaps=gaps,
            notes=tuple(notes),
            day_ahead_pr_auc=day_ahead.pr_auc if day_ahead else None,
            day_ahead_prevalence=day_ahead.prevalence if day_ahead else None,
            day_ahead_schedule_pr_auc=day_ahead.schedule_pr_auc if day_ahead else None,
            day_ahead_precision=day_ahead.precision if day_ahead else None,
            day_ahead_recall=day_ahead.recall if day_ahead else None,
            day_ahead_false_alarm_rate=day_ahead.false_alarm_rate if day_ahead else None,
            day_ahead_failures_total=day_ahead.failures_total if day_ahead else None,
            day_ahead_failures_warned=day_ahead.failures_warned if day_ahead else None,
        )
        return report, tuple(questions)
