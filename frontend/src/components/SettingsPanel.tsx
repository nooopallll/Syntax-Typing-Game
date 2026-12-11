import { useStore } from '../store/editor'

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      data-typing-ignore
      className={`tap relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
        checked
          ? 'border-accent bg-accent-deep'
          : 'border-line bg-editor hover:border-muted'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-[left] ${
          checked ? 'left-[18px] bg-bright' : 'left-0.5 bg-muted'
        }`}
      />
    </button>
  )
}

export default function SettingsPanel() {
  const sound = useStore((s) => s.settings.sound)
  const indent = useStore((s) => s.settings.indent)
  const setSound = useStore((s) => s.setSound)
  const setIndent = useStore((s) => s.setIndent)

  return (
    <div className="flex min-h-0 flex-col">
      <h2 className="px-3 py-2 text-[11px] font-semibold tracking-wide text-text">
        SETTINGS
      </h2>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2.5">
          <div>
            <p className="text-[12px] text-text">Suara ketikan</p>
            <p className="text-[10px] text-muted">
              Klik halus per karakter, dibuat Web Audio.
            </p>
          </div>
          <Switch checked={sound} onChange={setSound} label="Suara ketikan" />
        </div>

        <fieldset className="border-b border-line px-3 py-2.5">
          <legend className="mb-1.5 text-[12px] text-text">
            Lebar indentasi
          </legend>
          <div className="flex gap-1">
            {([2, 4] as const).map((size) => (
              <label
                key={size}
                className={`tap flex flex-1 cursor-pointer items-center justify-center gap-1.5 border px-2 py-1 text-[11px] ${
                  indent === size
                    ? 'border-accent bg-tabline text-bright'
                    : 'border-line text-muted hover:text-text'
                }`}
              >
                <input
                  type="radio"
                  name="indent"
                  value={size}
                  checked={indent === size}
                  onChange={() => setIndent(size)}
                  className="accent-accent"
                />
                {size} spasi
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-[10px] text-muted">
            Tab menyisipkan {indent} spasi saat posisi cocok dengan target.
          </p>
        </fieldset>

        <div className="px-3 py-2.5">
          <p className="text-[10px] leading-relaxed text-muted">
            Preferensi tersimpan di localStorage. Tekan Esc untuk mengulang
            sesi. Theme mengikuti Dark+ keras karena editor ini khusus kode.
          </p>
        </div>
      </div>
    </div>
  )
}
