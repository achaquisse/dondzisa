import { css } from "../style.ts";

type ClassOption = {
  name: string;
  time: string;
  bd?: string;
  bg?: string;
  fg?: string;
  onClick: () => void;
};

export function ClassSelector({ classes }: { classes?: ClassOption[] }) {
  return (
    <div style={css("display:flex;gap:7px;flex-wrap:wrap")}>
      {(classes || []).map((classOption, index) => (
        <button
          key={index}
          className="om-a9621c5dfb om-121e9873ad"
          onClick={classOption.onClick}
          style={css(
            "border:1px solid " +
              (classOption.bd ?? "") +
              ";background:" +
              (classOption.bg ?? "") +
              ";color:" +
              (classOption.fg ?? "") +
              ";border-radius:16px;padding:8px 12px;cursor:pointer;text-align:left;transition:all .2s cubic-bezier(.2,.8,.2,1)",
          )}
        >
          <div style={css("font-weight:500;font-size:11px")}>
            {classOption.name}
          </div>
          <div style={css("font-size:11px;opacity:.8")}>{classOption.time}</div>
        </button>
      ))}
    </div>
  );
}
