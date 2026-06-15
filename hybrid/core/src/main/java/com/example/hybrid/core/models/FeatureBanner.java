package com.example.hybrid.core.models;

import org.apache.sling.api.SlingHttpServletRequest;
import org.apache.sling.models.annotations.Model;
import org.apache.sling.models.annotations.DefaultInjectionStrategy;
import org.apache.sling.models.annotations.injectorspecific.ValueMapValue;

@Model(adaptables = SlingHttpServletRequest.class,
       defaultInjectionStrategy = DefaultInjectionStrategy.OPTIONAL)
public class FeatureBanner {

    @ValueMapValue private String eyebrow;
    @ValueMapValue private String title;
    @ValueMapValue private String image;
    @ValueMapValue private String ctaText;
    @ValueMapValue private String ctaLink;

    public String getEyebrow() { return eyebrow; }
    public String getTitle()   { return title; }
    public String getImage()   { return image; }
    public String getCtaText() { return ctaText; }
    public String getCtaLink() { return ctaLink; }
}
