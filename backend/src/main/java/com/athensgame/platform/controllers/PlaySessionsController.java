package com.athensgame.platform.controllers;

import com.athensgame.platform.models.AccountUserDetails;
import com.athensgame.platform.models.PlaySessionRequests.AnswerFollowUp;
import com.athensgame.platform.models.PlaySessionRequests.SelectThread;
import com.athensgame.platform.models.PlaySessionRequests.VerifyArrival;
import com.athensgame.platform.models.PlaySessionViews.Details;
import com.athensgame.platform.services.PlaySessionService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/play-sessions/{sessionId}")
public class PlaySessionsController {

    private final PlaySessionService sessions;

    public PlaySessionsController(PlaySessionService sessions) {
        this.sessions = sessions;
    }

    @GetMapping
    Details details(@AuthenticationPrincipal AccountUserDetails account, @PathVariable Long sessionId) {
        return sessions.details(account.id(), sessionId);
    }

    @PutMapping("/thread")
    Details selectThread(
            @AuthenticationPrincipal AccountUserDetails account, @PathVariable Long sessionId,
            @Valid @RequestBody SelectThread request) {
        return sessions.selectThread(account.id(), sessionId, request.threadPosition());
    }

    @PostMapping("/arrivals")
    Details verifyArrival(
            @AuthenticationPrincipal AccountUserDetails account, @PathVariable Long sessionId,
            @Valid @RequestBody VerifyArrival request) {
        return sessions.verifyArrival(account.id(), sessionId, request);
    }

    @PostMapping("/answers")
    Details answerFollowUp(
            @AuthenticationPrincipal AccountUserDetails account, @PathVariable Long sessionId,
            @Valid @RequestBody AnswerFollowUp request) {
        return sessions.answerFollowUp(account.id(), sessionId, request);
    }

    @PostMapping("/finish")
    Details finish(@AuthenticationPrincipal AccountUserDetails account, @PathVariable Long sessionId) {
        return sessions.finish(account.id(), sessionId);
    }
}
