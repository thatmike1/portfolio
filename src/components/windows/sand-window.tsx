import { WeatherHero } from "../weather-hero";

/**
 * powder lab's live example: the falling-sand world that used to open the front
 * page, in a box of its own on the tile of the project it grew out of. it spells
 * "sand" (the same four-letter footprint "mike" had), starts in the look that
 * matches the page (light is noon, dark is night) and keeps its three looks to
 * itself. a still picture until the first press inside it, then it runs while it
 * is on screen; under reduced motion it stays still and a press stamps sand
 */
export default function SandWindow() {
    return <WeatherHero mode="window" word="sand" />;
}
