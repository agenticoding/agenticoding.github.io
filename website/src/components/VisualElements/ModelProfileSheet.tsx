import type { ReactNode } from 'react';

import { ResponsiveDiagram } from './ResponsiveDiagram';
import { JOB_LABEL } from './benchmarkJobs.ts';
import { MODEL_CARDS, type ModelId } from './modelCardData';
import { formatScore, type PlottedBoard } from './modelProfileModel';
import { PROVENANCE } from './modelProfileMarks';
import styles from './ModelProfileSheet.module.css';
import textStyles from './modelProfile.module.css';

type ModelProfileSheetProps = {
  ariaLabel: string;
  /** Desktop drawing, at its own design width. */
  desktop: ReactNode;
  /** Phone layout: reflowing HTML that keeps the graph grammar. */
  mobile: ReactNode;
  /** Text that carries every number for a reader who cannot see the drawing. */
  table: ReactNode;
};

/** Chrome shared by the model-profile sheets: the responsive switch and the
 * hidden table. Each sheet owns only its drawing. A sheet's bottom is the
 * chapter caption: sources belong to prose, not to the drawing. */
export default function ModelProfileSheet({
  ariaLabel,
  desktop,
  mobile,
  table,
}: ModelProfileSheetProps) {
  return (
    <div className={styles.container}>
      <ResponsiveDiagram
        breakpoint="860px"
        mode="container"
        ariaLabel={ariaLabel}
        desktop={desktop}
        mobile={mobile}
      />
      {table}
    </div>
  );
}

/** A cell prints the score and its provenance, so the table carries what the
 * square's fill carries on the drawing. */
function boardValue(board: PlottedBoard, id: ModelId) {
  const mark = board.marks.find((entry) => entry.id === id);
  if (!mark) return 'not reported';
  const generation = mark.earlierGeneration
    ? `, ${mark.earlierGeneration}`
    : '';
  return `${formatScore(mark.value, board.unit)} (${PROVENANCE[mark.tag]}${generation})`;
}

/** The table has one column per board, so a job grouping cannot be drawn there:
 * the names travel inside the header instead. */
function boardJobs(board: PlottedBoard) {
  if (board.jobs.length === 0) return 'no listed job';
  return board.jobs.map((job) => JOB_LABEL[job]).join(', ');
}

function ScoreHead({ boards }: { boards: readonly PlottedBoard[] }) {
  return (
    <thead>
      <tr>
        <th scope="col">Card</th>
        {boards.map((board) => (
          <th key={board.id} scope="col">
            {board.label} · {boardJobs(board)}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function ScoreBody({ boards }: { boards: readonly PlottedBoard[] }) {
  return (
    <tbody>
      {MODEL_CARDS.map((card) => (
        <tr key={card.id}>
          <th scope="row">{card.shortName}</th>
          {boards.map((board) => (
            <td key={board.id}>{boardValue(board, card.id)}</td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

/** One hidden table per figure: a figure's table covers exactly the boards it
 * draws, and the figures together carry every published number. */
export function BoardScoreTable({
  boards,
  caption,
}: {
  boards: readonly PlottedBoard[];
  caption: ReactNode;
}) {
  return (
    <table className={textStyles.srOnly}>
      <caption>{caption}</caption>
      <ScoreHead boards={boards} />
      <ScoreBody boards={boards} />
    </table>
  );
}
