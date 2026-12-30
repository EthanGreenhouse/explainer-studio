import React from "react";
import { ExplainerCompositions } from "./ExplainerShort";
import { loadFonts } from "./fonts";

loadFonts();

export const Root: React.FC = () => <ExplainerCompositions />;
