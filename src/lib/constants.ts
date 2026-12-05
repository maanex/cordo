/** Limits set by Discord. See https://docs.discord.com/developers/components/reference */
export namespace MaxLengthConstants {

  export const BUTTON_LABEL = 80
  export const BUTTON_URL = 512
  export const SELECT_OPTION_LABEL = 100
  export const SELECT_OPTION_DESCRIPTION = 100
  export const SELECT_OPTION_VALUE = 100
  export const SELECT_PLACEHOLDER = 150
  export const TEXT_INPUT_PLACEHOLDER = 100
  export const TEXT_INPUT_VALUE = 4000
  export const TEXT_DISPLAY_CONTENT = 4000
  export const LABEL_LABEL = 45
  export const LABEL_DESCRIPTION = 100
  export const MODAL_TITLE = 45
  export const MEDIA_DESCRIPTION = 1024
  export const CUSTOM_ID = 100
  export const COMMAND_NAME = 32

}

export namespace CountConstants {

  /** total components in a message, nested ones included */
  export const MESSAGE_COMPONENTS = 40
  /** combined content of all text displays in a message or modal */
  export const TOTAL_TEXT_LENGTH = 4000
  export const ROW_BUTTONS = 5
  export const SELECT_OPTIONS = 25
  export const SELECT_VALUES = 25
  export const RADIO_OPTIONS_MIN = 2
  export const RADIO_OPTIONS_MAX = 10
  export const CHECKBOX_OPTIONS_MIN = 1
  export const CHECKBOX_OPTIONS_MAX = 10
  export const FILE_UPLOAD_VALUES = 10
  export const FILE_UPLOAD_TYPES = 10
  export const SECTION_TEXTS = 3
  /** top level components (labels and texts) in a modal */
  export const MODAL_COMPONENTS_MIN = 1
  export const MODAL_COMPONENTS_MAX = 5
  export const GALLERY_ITEMS = 10
  export const ACCENT_COLOR_MAX = 0xFFFFFF

}
