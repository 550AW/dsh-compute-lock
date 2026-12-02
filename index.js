/**
 * Host half of the compute-lock bundle: nothing to mount on the Host.
 *
 * The whole feature is a Web Client surface (the frame-wide lock screen in
 * shell.overlay and its toggle beside Settings), so this module only exists to
 * give the bundle an activatable Loader row.
 */
export function apply() {}
