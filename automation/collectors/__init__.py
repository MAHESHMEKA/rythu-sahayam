"""Official government source connectors and registry."""

from automation.collectors.base import BaseGovernmentConnector, PoliteHttpClient
from automation.collectors.registry import (
    APAgricultureConnector,
    APEGazetteConnector,
    APISetuMySchemeConnector,
    CentralAgricultureConnector,
    IndiaEGazetteConnector,
    MySchemeConnector,
    PIBConnector,
    SourceRegistry,
    build_default_registry,
)

__all__ = [
    "APAgricultureConnector",
    "APEGazetteConnector",
    "APISetuMySchemeConnector",
    "BaseGovernmentConnector",
    "CentralAgricultureConnector",
    "IndiaEGazetteConnector",
    "MySchemeConnector",
    "PIBConnector",
    "PoliteHttpClient",
    "SourceRegistry",
    "build_default_registry",
]
