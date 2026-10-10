deckScene("cover", {
  init(el) {
    deckKit.letters(el.querySelector(".cover-name"))
    deckKit.followPath(el.querySelector(".runner"), el.querySelector(".cover-trace path"))
  },
})
