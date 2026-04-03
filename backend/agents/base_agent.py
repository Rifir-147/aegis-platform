"""
Aegis Platform — Abstract Base Agent
All agents (Attacker, Auditor) inherit from this class.
"""

import logging
from abc import ABC, abstractmethod
from typing import Any, Dict


class Agent(ABC):
    """Abstract base class for all Aegis agents."""

    def __init__(self, name: str, role: str):
        self._name = name
        self._role = role
        self.logger = logging.getLogger(f"aegis.agent.{name}")
        self.logger.setLevel(logging.INFO)

    @property
    def agent_name(self) -> str:
        return self._name

    @property
    def agent_role(self) -> str:
        return self._role

    @abstractmethod
    async def execute(self, context: Dict[str, Any]) -> Dict[str, Any]:
        """
        Execute the agent's primary action.

        Args:
            context: Dictionary containing input parameters for the agent.

        Returns:
            Dictionary containing the agent's output.
        """
        raise NotImplementedError

    def __repr__(self) -> str:
        return f"<Agent name='{self._name}' role='{self._role}'>"
