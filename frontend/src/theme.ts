import { createTheme, type MantineColorsTuple } from "@mantine/core";

const gold: MantineColorsTuple = [
  "#FDF8EE", // 0 — gold-pale
  "#FBF0D9",
  "#F5E0B0",
  "#EDCB7E",
  "#D4AA3A",
  "#C49A2A",
  "#A67C1C", // 6 — gold-light
  "#8B6914", // 7 — gold (primary)
  "#715512",
  "#5A430E",
];

const navy: MantineColorsTuple = [
  "#E8ECF2",
  "#C5CEDC",
  "#9BAEC6",
  "#6E8DB0",
  "#4A6F97",
  "#2F5580",
  "#1B2B4B", // 6 — navy
  "#162340",
  "#111C34",
  "#0C1528",
];

const shared = {
  fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  headings: {
    fontFamily: "'Playfair Display', Georgia, serif",
  },
  primaryColor: "gold",
  colors: { gold, navy },
  radius: {
    xs: "4px",
    sm: "4px",
    md: "8px",
    lg: "12px",
    xl: "16px",
  },
  defaultRadius: "sm" as const,
};

const sharedComponents = {
  Modal: {
    defaultProps: {
      radius: "lg",
      shadow: "lg",
      overlayProps: { backgroundOpacity: 0.4, blur: 4 },
    },
    styles: () => ({
      title: {
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSize: 20,
        fontWeight: 500,
        color: "var(--ink)",
        letterSpacing: "-.3px",
      },
      header: {
        borderBottom: "1px solid var(--border)",
      },
      body: {
        padding: "24px 28px",
      },
    }),
  },
  Badge: {
    defaultProps: {
      variant: "light",
      size: "sm",
    },
  },
  Button: {
    defaultProps: { radius: "sm" },
    styles: () => ({
      root: { fontWeight: 500, letterSpacing: "-.1px" },
    }),
  },
  Anchor: {
    styles: () => ({
      root: { textUnderlineOffset: 2 },
    }),
  },
  NativeSelect: {
    defaultProps: { radius: "sm" },
  },
  Switch: {
    defaultProps: { radius: "xl" },
  },
};

const tableStyles = () => ({
  th: {
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: ".6px",
    textTransform: "uppercase" as const,
    color: "var(--ink-3)",
  },
  td: {
    fontSize: 13.5,
    verticalAlign: "middle" as const,
  },
});

export const lightTheme = createTheme({
  ...shared,
  primaryShade: 7,
  shadows: {
    xs: "0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04)",
    sm: "0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04)",
    md: "0 4px 12px rgba(0,0,0,.06), 0 1px 3px rgba(0,0,0,.04)",
    lg: "0 20px 40px rgba(0,0,0,.10), 0 4px 12px rgba(0,0,0,.06)",
    xl: "0 20px 40px rgba(0,0,0,.10), 0 4px 12px rgba(0,0,0,.06)",
  },
  components: {
    ...sharedComponents,
    Table: {
      defaultProps: {
        verticalSpacing: "sm",
        horizontalSpacing: "md",
        withTableBorder: false,
        withColumnBorders: false,
        highlightOnHover: true,
        highlightOnHoverColor: "#F0F4FF",
      },
      styles: tableStyles,
    },
  },
});

export const darkTheme = createTheme({
  ...shared,
  primaryShade: 4,
  shadows: {
    xs: "0 1px 3px rgba(0,0,0,.3), 0 1px 2px rgba(0,0,0,.2)",
    sm: "0 1px 3px rgba(0,0,0,.3), 0 1px 2px rgba(0,0,0,.2)",
    md: "0 4px 12px rgba(0,0,0,.3), 0 1px 3px rgba(0,0,0,.2)",
    lg: "0 20px 40px rgba(0,0,0,.5), 0 4px 12px rgba(0,0,0,.3)",
    xl: "0 20px 40px rgba(0,0,0,.5), 0 4px 12px rgba(0,0,0,.3)",
  },
  components: {
    ...sharedComponents,
    Table: {
      defaultProps: {
        verticalSpacing: "sm",
        horizontalSpacing: "md",
        withTableBorder: false,
        withColumnBorders: false,
        highlightOnHover: true,
        highlightOnHoverColor: "#FFFFFF0A",
      },
      styles: tableStyles,
    },
  },
});
