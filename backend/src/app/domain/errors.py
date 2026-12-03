class DomainError(Exception):
    code = "domain_error"
    message = "Request failed"

    def __init__(self, message: str | None = None) -> None:
        if message is not None:
            self.message = message
        super().__init__(self.message)


class ModelFailure(DomainError):
    code = "model_failure"
    message = "Language model failed"


class EmbeddingsFailure(ModelFailure):
    code = "embeddings_failure"
    message = "Embeddings service unavailable"


class DecisionFailure(ModelFailure):
    code = "decision_failure"
    message = "Decision model failed"


class InvalidQuestion(DomainError):
    code = "invalid_question"
    message = "Decision question is invalid"


class InvalidConversation(DomainError):
    code = "invalid_conversation"
    message = "Conversation is invalid"


class AudioTooLarge(DomainError):
    code = "audio_too_large"
    message = "Audio file is too large"


class InvalidAudio(DomainError):
    code = "invalid_audio"
    message = "Audio is invalid"


class SpeechNotDetected(DomainError):
    code = "speech_not_detected"
    message = "No speech detected"


class ChatUnavailable(DomainError):
    code = "chat_unavailable"
    message = "Chat model is not configured"


class SpeechUnavailable(DomainError):
    code = "speech_unavailable"
    message = "Speech recognition unavailable"
