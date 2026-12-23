/*
 * the questions the buzz toy asks. all of them are made up: the real ones are nobody's
 * business but mine. `said` is what the agent does with each answer, in the same order
 */
export type BuzzQuestion = {
    from: string;
    ask: string;
    why: string;
    answers: ReadonlyArray<string>;
    said: ReadonlyArray<string>;
};

export const BUZZ_QUESTIONS: ReadonlyArray<BuzzQuestion> = [
    {
        from: "choir practice",
        ask: "trim the silence at the end?",
        why: "eight seconds in, sora comes back for one last bark.",
        answers: ["cut it", "let her finish"],
        said: ["the short version's ready.", "sora gets the last word."],
    },
    {
        from: "phone layout",
        ask: "who gets the spare pixel?",
        why: "the screen's 393 pixels wide and i've got two equal columns.",
        answers: ["left", "right", "put it in the gap"],
        said: ["left wins by a pixel.", "right wins by a pixel.", "two equal columns. wider gap."],
    },
    {
        from: "file tidy",
        ask: "which copy of final.png do i keep?",
        why: "final.png is newer than final-final.png.",
        answers: ["the newest", "compare them first"],
        said: ["kept final.png.", "same picture. of course."],
    },
    {
        from: "print queue",
        ask: "should i try page two again?",
        why: "page one just came out twice.",
        answers: ["try again", "cancel the job", "save a pdf"],
        said: ["three copies of page one.", "it says it's cancelling.", "two pages. in order."],
    },
    {
        from: "sand test",
        ask: "what happens when the sand hits the bottom?",
        why: "i left a hole in the floor.",
        answers: ["plug it", "wrap it round"],
        said: ["the pile's getting taller.", "it's raining sand."],
    },
    {
        from: "screenshot duty",
        ask: "do i fix the typo in the screenshot?",
        why: "i checked. it's in the app too.",
        answers: ["fix both", "leave the evidence"],
        said: ["fixed it and took a new one.", "the screenshot's accurate."],
    },
    {
        from: "test run",
        ask: "do i keep trying to make it fail?",
        why: "it failed once, then passed all night.",
        answers: ["one more night", "try a slower phone"],
        said: ["i'll take the night shift.", "found one in a drawer."],
    },
    {
        from: "night mode",
        ask: "when do i switch the lights off?",
        why: "the page goes dark at sunset, even if the laptop's in light mode.",
        answers: ["follow the laptop", "stick with sunset"],
        said: ["the laptop gets the switch.", "the sun gets the switch."],
    },
];
