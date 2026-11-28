import type { ReactNode } from "react";

type LabShellProps = {
  number: string;
  title: string;
  task: string;
  stage: ReactNode;
  controls: ReactNode;
  observations: ReactNode;
  math?: ReactNode;
  stageClassName?: string;
};

export default function LabShell({
  number,
  title,
  task,
  stage,
  controls,
  observations,
  math,
  stageClassName = "lab-stage",
}: LabShellProps) {
  const headingId = `lab-${number}`;

  return (
    <section className="lab-shell" aria-labelledby={headingId}>
      <header className="lab-shell__head">
        <span className="lab-shell__num">实验 {number}</span>
        <h3 className="lab-shell__title" id={headingId}>
          {title}
        </h3>
        <p className="lab-shell__task">{task}</p>
      </header>

      <div className="lab-shell__body">
        <div className={stageClassName}>{stage}</div>
        <div className="lab-controls">{controls}</div>
      </div>

      <div className="lab-observations">{observations}</div>

      {math ? (
        <details className="lab-math">
          <summary>数学说明</summary>
          <div className="lab-math__body">{math}</div>
        </details>
      ) : null}
    </section>
  );
}
